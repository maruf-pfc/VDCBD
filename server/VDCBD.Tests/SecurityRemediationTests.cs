using System.Reflection;
using System.Security.Claims;
using System.Text;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using VDCBD.API.Common;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.Controllers;
using VDCBD.API.DTOs.Auth;
using VDCBD.API.DTOs.Course;
using VDCBD.API.DTOs.Lesson;
using VDCBD.API.DTOs.User;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using VDCBD.API.Services;
using VDCBD.API.Validators;

namespace VDCBD.Tests;

public class SecurityRemediationTests
{
    private static AppDbContext CreateInMemoryContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString("N"))
            .Options;
        return new AppDbContext(options);
    }

    private static Mock<UserManager<ApplicationUser>> CreateMockUserManager()
    {
        var store = new Mock<IUserStore<ApplicationUser>>();
        return new Mock<UserManager<ApplicationUser>>(
            store.Object, null!, null!, null!, null!, null!, null!, null!, null!);
    }

    [Theory]
    [InlineData("GetUserSummary")]
    [InlineData("GetAllUsers")]
    [InlineData("GetUserById")]
    [InlineData("ExportUsers")]
    public void UserController_AdminReadAndExportEndpoints_RequireAdminRole(string actionName)
    {
        var method = typeof(UserController).GetMethod(actionName)!;
        var allowAnon = method.GetCustomAttributes<AllowAnonymousAttribute>(true);
        Assert.Empty(allowAnon);

        var auth = Assert.Single(method.GetCustomAttributes<AuthorizeAttribute>(true));
        Assert.Equal("Admin", auth.Roles);
    }

    [Fact]
    public async Task CourseFeedbackController_PublicEndpoints_DoNotExposeStudentEmails()
    {
        using var context = CreateInMemoryContext();
        var user = new ApplicationUser
        {
            Id = "student-1",
            UserName = "secret@example.com",
            Email = "secret@example.com",
            FullName = "Student One"
        };
        var course = new Course
        {
            Id = Guid.NewGuid(),
            Title = "Structural Analysis",
            Description = "Course description",
            Price = 1000,
            IsPublished = true
        };
        context.Users.Add(user);
        context.Courses.Add(course);
        context.CourseFeedbacks.Add(new CourseFeedback
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            CourseId = course.Id,
            Comment = "Great course!",
            Rating = 5,
            Sentiment = "Positive",
            CreatedAt = DateTimeOffset.UtcNow
        });
        await context.SaveChangesAsync();

        var controller = new CourseFeedbackController(context);

        var byCourse = await controller.GetCourseFeedbacksPublic(course.Id, CancellationToken.None);
        var byCourseOk = Assert.IsType<OkObjectResult>(byCourse.Result);
        var byCoursePayload = Assert.IsType<ApiResponse<IEnumerable<FeedbackResponseDto>>>(byCourseOk.Value);
        Assert.All(byCoursePayload.Data!, f => Assert.Null(f.UserEmail));

        var allPublic = await controller.GetPublicFeedbacksAll(CancellationToken.None);
        var allPublicOk = Assert.IsType<OkObjectResult>(allPublic.Result);
        var allPublicPayload = Assert.IsType<ApiResponse<IEnumerable<FeedbackResponseDto>>>(allPublicOk.Value);
        Assert.All(allPublicPayload.Data!, f => Assert.Null(f.UserEmail));
    }

    [Fact]
    public async Task WebhookController_ReceiveMessage_RejectsUnauthenticatedRequest()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["WhatsApp:WebhookSecret"] = "super-secret-value"
            })
            .Build();

        var controller = new WebhookController(
            Mock.Of<ICmsService>(),
            Mock.Of<IHttpClientFactory>(),
            config,
            NullLogger<WebhookController>.Instance);

        var body = Encoding.UTF8.GetBytes("{\"sender\":\"8801700000000\",\"message\":\"hello\"}");
        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                Request = { Body = new MemoryStream(body) }
            }
        };

        var result = await controller.ReceiveMessage();
        Assert.IsType<UnauthorizedObjectResult>(result);
    }

    [Fact]
    public void FluentValidation_AssemblyScan_RegistersApplicationValidators()
    {
        var services = new ServiceCollection();
        services.AddValidatorsFromAssemblyContaining<RegisterRequestDtoValidator>();
        using var sp = services.BuildServiceProvider();

        Assert.NotNull(sp.GetService<IValidator<RegisterRequestDto>>());
        Assert.NotNull(sp.GetService<IValidator<LoginRequestDto>>());
    }

    [Fact]
    public void PaginationParams_ClampsPageNumberAndPageSize()
    {
        var p = new PaginationParams { PageNumber = -5, PageSize = 9999 };
        Assert.Equal(1, p.PageNumber);
        Assert.Equal(100, p.PageSize);
    }

    [Fact]
    public async Task UserService_ExportCsv_NeutralizesFormulaInjection()
    {
        using var context = CreateInMemoryContext();
        context.Users.Add(new ApplicationUser
        {
            Id = "u1",
            UserName = "evil@example.com",
            Email = "evil@example.com",
            FullName = "=CMD|' /C calc'!A0",
            PhoneNumber = "+8801700000000",
            Role = "Student",
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        });
        await context.SaveChangesAsync();

        var service = new UserService(
            context,
            CreateMockUserManager().Object,
            new Mock<RoleManager<IdentityRole>>(Mock.Of<IRoleStore<IdentityRole>>(), null!, null!, null!, null!).Object,
            Mock.Of<IFileUploadService>());

        var bytes = await service.ExportUsersCsvAsync(new UserFilterParams());
        var csv = Encoding.UTF8.GetString(bytes);

        Assert.Contains("\"'=CMD|' /C calc'!A0\"", csv);
        Assert.Contains("\"'+8801700000000\"", csv);
    }

    [Fact]
    public async Task UserService_UpdateUserRole_RejectsDisallowedRole()
    {
        using var context = CreateInMemoryContext();
        var user = new ApplicationUser { Id = "u1", Email = "u@example.com", Role = "Student" };
        var userManager = CreateMockUserManager();
        userManager.Setup(m => m.FindByIdAsync("u1")).ReturnsAsync(user);

        var service = new UserService(
            context,
            userManager.Object,
            new Mock<RoleManager<IdentityRole>>(Mock.Of<IRoleStore<IdentityRole>>(), null!, null!, null!, null!).Object,
            Mock.Of<IFileUploadService>());

        var ex = await Assert.ThrowsAsync<ApiException>(() => service.UpdateUserRoleAsync("u1", "SuperOwnerHacker"));
        Assert.Equal(400, ex.StatusCode);
    }

    [Fact]
    public async Task UserService_BulkUpdateStatus_PreservesAtLeastOneActiveAdmin()
    {
        using var context = CreateInMemoryContext();
        context.Users.AddRange(
            new ApplicationUser { Id = "a1", Email = "a1@example.com", Role = "Admin", IsActive = true, CreatedAt = DateTime.UtcNow },
            new ApplicationUser { Id = "a2", Email = "a2@example.com", Role = "Admin", IsActive = true, CreatedAt = DateTime.UtcNow }
        );
        await context.SaveChangesAsync();

        var service = new UserService(
            context,
            CreateMockUserManager().Object,
            new Mock<RoleManager<IdentityRole>>(Mock.Of<IRoleStore<IdentityRole>>(), null!, null!, null!, null!).Object,
            Mock.Of<IFileUploadService>());

        await service.BulkUpdateStatusAsync(new BulkStatusDto
        {
            UserIds = new List<string> { "a1", "a2" },
            IsActive = false
        });

        var admins = await context.Users.ToListAsync();
        Assert.All(admins, a => Assert.True(a.IsActive));
    }

    [Fact]
    public async Task CourseModuleService_AddLesson_RejectsUnsafeVideoUrlScheme()
    {
        using var context = CreateInMemoryContext();
        var course = new Course { Id = Guid.NewGuid(), Title = "Test", Price = 0, IsPublished = true };
        var module = new CourseModule { Id = Guid.NewGuid(), CourseId = course.Id, Title = "M1", Order = 1, IsPublished = true };
        context.Courses.Add(course);
        context.CourseModules.Add(module);
        await context.SaveChangesAsync();

        var service = new CourseModuleService(context);
        var ex = await Assert.ThrowsAsync<ApiException>(() => service.AddLessonAsync(new CreateLessonDto
        {
            ModuleId = module.Id,
            Title = "Bad Lesson",
            VideoUrl = "javascript:alert(1)",
            Order = 1
        }));
        Assert.Equal(400, ex.StatusCode);
    }

    [Fact]
    public async Task SeminarService_GetById_ThrowsNotFoundException()
    {
        using var context = CreateInMemoryContext();
        var service = new SeminarService(context);

        await Assert.ThrowsAsync<NotFoundException>(() => service.GetByIdAsync(Guid.NewGuid()));
    }

    [Fact]
    public async Task PaymentService_GetInvoicePdf_RejectsPendingPayment()
    {
        using var context = CreateInMemoryContext();
        var user = new ApplicationUser { Id = "u1", UserName = "u1@example.com", Email = "u1@example.com", FullName = "U1" };
        var course = new Course { Id = Guid.NewGuid(), Title = "Course", Price = 500, IsPublished = true };
        var payment = new PaymentRecord
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            CourseId = course.Id,
            Amount = 500,
            Currency = "BDT",
            Status = "Pending",
            CreatedAt = DateTime.UtcNow
        };
        context.Users.Add(user);
        context.Courses.Add(course);
        context.Payments.Add(payment);
        await context.SaveChangesAsync();

        var service = new PaymentService(
            context,
            CreateMockUserManager().Object,
            new ConfigurationBuilder().Build(),
            Mock.Of<IHttpClientFactory>(),
            Mock.Of<IMemoryCache>());

        var ex = await Assert.ThrowsAsync<ApiException>(() => service.GetInvoicePdfAsync(payment.Id, "u1", false));
        Assert.Equal(400, ex.StatusCode);
    }
}
