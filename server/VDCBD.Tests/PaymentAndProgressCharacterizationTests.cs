using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using VDCBD.API.Common.Exceptions;
using Moq;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Payment;
using VDCBD.API.DTOs.Progress;
using VDCBD.API.Models;
using VDCBD.API.Services;

namespace VDCBD.Tests;

public class PaymentAndProgressCharacterizationTests : IDisposable
{
    private const string UserId = "student-user-id";
    private readonly AppDbContext _context;
    private readonly Mock<UserManager<ApplicationUser>> _userManager;
    private readonly PaymentService _paymentService;
    private readonly ProgressService _progressService;

    public PaymentAndProgressCharacterizationTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        _context = new AppDbContext(options);
        _userManager = CreateUserManagerMock();

        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Frontend:BaseUrl"] = "http://localhost:3000",
                ["SSLCommerz:StoreId"] = "testbox",
                ["SSLCommerz:StorePassword"] = "qwerty",
                ["SSLCommerz:BaseUrl"] = "https://sandbox.sslcommerz.com"
            })
            .Build();

        var httpClientFactory = new Mock<IHttpClientFactory>();
        _paymentService = new PaymentService(_context, _userManager.Object, configuration, httpClientFactory.Object);
        _progressService = new ProgressService(_context);

        SeedUser();
    }

    public void Dispose() => _context.Dispose();

    [Fact]
    public async Task InitiateGateway_MissingConfiguration_DoesNotCreatePendingPayment()
    {
        var course = await SeedCourseAsync(price: 1500m);
        var factory = new Mock<IHttpClientFactory>(MockBehavior.Strict);
        var service = new PaymentService(_context, _userManager.Object,
            new ConfigurationBuilder().Build(), factory.Object);

        await Assert.ThrowsAsync<ApiException>(() =>
            service.InitiateSSLCommerzPaymentAsync(UserId, course.Id, "https://api.example.com"));

        Assert.Empty(await _context.Payments.ToListAsync());
    }

    [Fact]
    public async Task InitiateGateway_ProductionSandboxWithoutOptIn_DoesNotCreatePendingPayment()
    {
        var course = await SeedCourseAsync(price: 1500m);
        var environment = new Mock<IHostEnvironment>();
        environment.SetupGet(e => e.EnvironmentName).Returns(Environments.Production);
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["SSLCommerz:StoreId"] = "testbox",
            ["SSLCommerz:StorePassword"] = "qwerty",
            ["SSLCommerz:BaseUrl"] = "https://sandbox.sslcommerz.com",
            ["Backend:BaseUrl"] = "https://api.example.com"
        }).Build();
        var service = new PaymentService(_context, _userManager.Object, config,
            new Mock<IHttpClientFactory>(MockBehavior.Strict).Object, environment: environment.Object);

        await Assert.ThrowsAsync<ApiException>(() =>
            service.InitiateSSLCommerzPaymentAsync(UserId, course.Id, "https://api.example.com"));

        Assert.Empty(await _context.Payments.ToListAsync());
    }

    [Fact]
    public async Task RequestEnrollmentAsync_FreeCourse_CreatesSuccessPaymentAndEnrollment()
    {
        var course = await SeedCourseAsync(price: 0m);

        var response = await _paymentService.RequestEnrollmentAsync(UserId, new InitiatePaymentDto
        {
            CourseId = course.Id,
            Amount = 0m,
            PaymentMethod = "Free Enrollment",
            TransactionId = "FREE-CLIENT-IGNORED",
            PhoneNumber = "N/A"
        });

        Assert.Equal("Success", response.Status);
        Assert.True(response.IsEnrolled);
        Assert.True(await _context.Enrollments.AnyAsync(e => e.UserId == UserId && e.CourseId == course.Id));

        var payment = await _context.Payments.SingleAsync(p => p.UserId == UserId && p.CourseId == course.Id);
        Assert.Equal(0m, payment.Amount);
        Assert.Equal("Success", payment.Status);
        Assert.StartsWith("FREE_", payment.TransactionId);
    }

    [Fact]
    public async Task RequestEnrollmentAsync_PaidCourse_CreatesPendingPaymentWithoutEnrollment()
    {
        var course = await SeedCourseAsync(price: 1500m);

        var response = await _paymentService.RequestEnrollmentAsync(UserId, new InitiatePaymentDto
        {
            CourseId = course.Id,
            Amount = 1500m,
            PaymentMethod = "bKash",
            TransactionId = "TXN-001",
            PhoneNumber = "01700000000"
        });

        Assert.Equal("Pending", response.Status);
        Assert.False(response.IsEnrolled);
        Assert.False(await _context.Enrollments.AnyAsync(e => e.UserId == UserId && e.CourseId == course.Id));

        var payment = await _context.Payments.SingleAsync(p => p.TransactionId == "TXN-001");
        Assert.Equal(1500m, payment.Amount);
        Assert.Equal("Pending", payment.Status);
    }

    [Fact]
    public async Task RequestEnrollmentAsync_PaidCourse_StoresServerSideCoursePriceInsteadOfClientAmount()
    {
        var course = await SeedCourseAsync(price: 1500m);

        await _paymentService.RequestEnrollmentAsync(UserId, new InitiatePaymentDto
        {
            CourseId = course.Id,
            Amount = 1m,
            PaymentMethod = "bKash",
            TransactionId = "TXN-LOW-AMOUNT",
            PhoneNumber = "01700000000"
        });

        var payment = await _context.Payments.SingleAsync(p => p.TransactionId == "TXN-LOW-AMOUNT");
        Assert.Equal(1500m, payment.Amount);
    }

    [Fact]
    public async Task RequestEnrollmentAsync_UserAlreadyHasActivePayment_ThrowsApiException()
    {
        var course = await SeedCourseAsync(price: 1500m);

        // First purchase request succeeds
        await _paymentService.RequestEnrollmentAsync(UserId, new InitiatePaymentDto
        {
            CourseId = course.Id,
            Amount = 1500m,
            PaymentMethod = "bKash",
            TransactionId = "TXN-FIRST",
            PhoneNumber = "01700000000"
        });

        // Duplicate purchase attempt by the same student for the same course must throw
        var ex = await Assert.ThrowsAsync<VDCBD.API.Common.Exceptions.ApiException>(() =>
            _paymentService.RequestEnrollmentAsync(UserId, new InitiatePaymentDto
            {
                CourseId = course.Id,
                Amount = 1500m,
                PaymentMethod = "bKash",
                TransactionId = "TXN-SECOND",
                PhoneNumber = "01700000000"
            }));

        Assert.Equal(400, ex.StatusCode);
        Assert.Contains("pending payment verification", ex.Message);
    }

    [Fact]
    public async Task ApprovePaymentAsync_CreatesEnrollmentAndCancelsSiblingPendingPayments()
    {
        var course = await SeedCourseAsync(price: 2000m);
        var approvedPayment = await SeedPaymentAsync(course.Id, "TXN-APPROVE", "Pending");
        await SeedPaymentAsync(course.Id, "TXN-SIBLING", "Pending");

        var result = await _paymentService.ApprovePaymentAsync(approvedPayment.Id);

        Assert.True(result);
        Assert.True(await _context.Enrollments.AnyAsync(e => e.UserId == UserId && e.CourseId == course.Id && e.IsActive));
        Assert.Equal("Success", (await _context.Payments.SingleAsync(p => p.Id == approvedPayment.Id)).Status);
        Assert.Equal("Cancelled", (await _context.Payments.SingleAsync(p => p.TransactionId == "TXN-SIBLING")).Status);
    }

    [Fact]
    public async Task RefundPaymentAsync_MarksPaymentRefundedAndPreservesInactiveEnrollment()
    {
        var course = await SeedCourseAsync(price: 2000m);
        var payment = await SeedPaymentAsync(course.Id, "TXN-REFUND", "Success");
        _context.Enrollments.Add(new Enrollment { UserId = UserId, CourseId = course.Id, IsActive = true });
        await _context.SaveChangesAsync();

        var result = await _paymentService.RefundPaymentAsync(payment.Id);

        Assert.True(result);
        Assert.Equal("Refunded", (await _context.Payments.SingleAsync(p => p.Id == payment.Id)).Status);
        Assert.False((await _context.Enrollments.SingleAsync(e => e.UserId == UserId && e.CourseId == course.Id)).IsActive);
    }

    [Fact]
    public async Task MarkLessonCompleteAsync_IssuesCertificateOnlyAfterEveryPublishedLessonIsComplete()
    {
        var course = await SeedCourseWithLessonsAsync(lessonCount: 2);
        var lessonIds = await _context.VideoLessons.OrderBy(l => l.Order).Select(l => l.Id).ToListAsync();
        _context.Enrollments.Add(new Enrollment { UserId = UserId, CourseId = course.Id, IsActive = true });
        await _context.SaveChangesAsync();

        await _progressService.MarkLessonCompleteAsync(UserId, new MarkLessonCompleteDto { LessonId = lessonIds[0] });

        var partialProgress = await _progressService.GetCourseProgressAsync(UserId, course.Id);
        Assert.Equal(50, partialProgress.ProgressPercentage);
        Assert.False(partialProgress.IsCourseCompleted);
        Assert.False(await _context.Certificates.AnyAsync(c => c.UserId == UserId && c.CourseId == course.Id));

        await _progressService.MarkLessonCompleteAsync(UserId, new MarkLessonCompleteDto { LessonId = lessonIds[1] });

        var completeProgress = await _progressService.GetCourseProgressAsync(UserId, course.Id);
        Assert.Equal(100, completeProgress.ProgressPercentage);
        Assert.True(completeProgress.IsCourseCompleted);

        var certificate = await _context.Certificates.SingleAsync(c => c.UserId == UserId && c.CourseId == course.Id);
        Assert.StartsWith("CERT-", certificate.CertificateNumber);
    }

    [Fact]
    public async Task MarkLessonCompleteAsync_InactiveEnrollment_IsRejected()
    {
        var course = await SeedCourseWithLessonsAsync(1);
        var lessonId = await _context.VideoLessons.Select(l => l.Id).SingleAsync();
        _context.Enrollments.Add(new Enrollment { UserId = UserId, CourseId = course.Id, IsActive = false });
        await _context.SaveChangesAsync();

        await Assert.ThrowsAsync<VDCBD.API.Common.Exceptions.ApiException>(
            () => _progressService.MarkLessonCompleteAsync(UserId, new MarkLessonCompleteDto { LessonId = lessonId }));
        Assert.False(await _context.LessonProgresses.AnyAsync());
    }

    [Fact]
    public async Task MarkLessonCompleteAsync_UnpublishedLesson_IsRejected()
    {
        var course = await SeedCourseWithLessonsAsync(1);
        var lesson = await _context.VideoLessons.SingleAsync();
        lesson.IsPublished = false;
        _context.Enrollments.Add(new Enrollment { UserId = UserId, CourseId = course.Id, IsActive = true });
        await _context.SaveChangesAsync();

        await Assert.ThrowsAsync<VDCBD.API.Common.Exceptions.NotFoundException>(
            () => _progressService.MarkLessonCompleteAsync(UserId, new MarkLessonCompleteDto { LessonId = lesson.Id }));
        Assert.False(await _context.Certificates.AnyAsync());
    }

    [Fact]
    public async Task GetCourseProgressAsync_IgnoresCompletedUnpublishedLessons()
    {
        var course = await SeedCourseWithLessonsAsync(2);
        var lessons = await _context.VideoLessons.OrderBy(l => l.Order).ToListAsync();
        _context.Enrollments.Add(new Enrollment { UserId = UserId, CourseId = course.Id, IsActive = true });
        await _context.SaveChangesAsync();

        await _progressService.MarkLessonCompleteAsync(UserId, new MarkLessonCompleteDto { LessonId = lessons[0].Id });
        lessons[0].IsPublished = false;
        await _context.SaveChangesAsync();

        var progress = await _progressService.GetCourseProgressAsync(UserId, course.Id);
        Assert.Equal(1, progress.TotalLessons);
        Assert.Equal(0, progress.CompletedLessons);
        Assert.Equal(0, progress.ProgressPercentage);
        Assert.False(progress.IsCourseCompleted);
    }

    [Fact]
    public async Task IssuedCertificate_WithoutStoredPdf_DoesNotReturnMockupUrl()
    {
        var course = await SeedCourseWithLessonsAsync(1);
        var lesson = await _context.VideoLessons.SingleAsync();
        _context.Enrollments.Add(new Enrollment { UserId = UserId, CourseId = course.Id, IsActive = true });
        await _context.SaveChangesAsync();

        await _progressService.MarkLessonCompleteAsync(UserId, new MarkLessonCompleteDto { LessonId = lesson.Id });
        var certificate = await _progressService.GetCertificateAsync(UserId, course.Id);
        Assert.NotNull(certificate);
        Assert.Null(certificate.CertificateUrl);
        var publicCertificate = await _progressService.GetCertificateByIdAsync(certificate.Id);
        Assert.NotNull(publicCertificate);
        Assert.Null(publicCertificate.CertificateUrl);
        Assert.Null(await _progressService.GetCertificateByIdAsync(certificate.Id, "another-user"));
    }

    [Fact]
    public async Task RefundedPayment_CannotBeApprovedAgain()
    {
        var course = await SeedCourseAsync(1000m);
        var payment = await SeedPaymentAsync(course.Id, "REFUNDED", "Refunded");
        await Assert.ThrowsAsync<VDCBD.API.Common.Exceptions.ApiException>(
            () => _paymentService.ApprovePaymentAsync(payment.Id));
        Assert.Equal("Refunded", payment.Status);
    }

    [Fact]
    public async Task RefundPaymentAsync_OtherSuccessfulPurchase_PreservesAccess()
    {
        var course = await SeedCourseAsync(1000m);
        var payment = await SeedPaymentAsync(course.Id, "REFUND-ONE", "Success");
        await SeedPaymentAsync(course.Id, "KEEP-ONE", "Success");
        _context.Enrollments.Add(new Enrollment { UserId = UserId, CourseId = course.Id, IsActive = true });
        await _context.SaveChangesAsync();
        await _paymentService.RefundPaymentAsync(payment.Id);
        Assert.True((await _context.Enrollments.SingleAsync()).IsActive);
    }

    [Fact]
    public async Task GatewayCallback_CannotModifyManualPaymentOrRefundedPayment()
    {
        var course = await SeedCourseAsync(1000m);
        var manual = await SeedPaymentAsync(course.Id, "MANUAL", "Pending");
        var refunded = await SeedPaymentAsync(course.Id, "REF-GATEWAY", "Refunded");
        refunded.PaymentMethod = "SSLCommerz";
        await _context.SaveChangesAsync();
        await _paymentService.HandleSSLCommerzCallbackAsync(manual.TransactionId, "", "fail");
        await _paymentService.HandleSSLCommerzCallbackAsync(refunded.TransactionId, "", "success");
        Assert.Equal("Pending", manual.Status);
        Assert.Equal("Refunded", refunded.Status);
    }

    [Fact]
    public async Task CourseProgress_OnlyReturnsPublishedLessonsOfRequestedCourse()
    {
        var course = await SeedCourseWithLessonsAsync(1);
        var other = await SeedCourseWithLessonsAsync(1);
        var lesson = await _context.VideoLessons.SingleAsync(v => v.Module!.CourseId == other.Id);
        _context.Enrollments.Add(new Enrollment { UserId = UserId, CourseId = other.Id, IsActive = true });
        await _context.SaveChangesAsync();
        await _progressService.MarkLessonCompleteAsync(UserId, new MarkLessonCompleteDto { LessonId = lesson.Id });
        var progress = await _progressService.GetCourseProgressAsync(UserId, course.Id);
        Assert.Empty(progress.CompletedLessonIds);
    }

    [Fact]
    public async Task FreeReEnrollment_ReactivatesHistoricalEnrollment()
    {
        var course = await SeedCourseAsync(0m);
        var enrollment = new Enrollment { UserId = UserId, CourseId = course.Id, IsActive = false };
        _context.Enrollments.Add(enrollment);
        await _context.SaveChangesAsync();
        var result = await _paymentService.RequestEnrollmentAsync(UserId, new InitiatePaymentDto
        {
            CourseId = course.Id, PaymentMethod = "Free", TransactionId = "", PhoneNumber = ""
        });
        Assert.True(result.IsEnrolled);
        Assert.Equal(enrollment.Id, (await _context.Enrollments.SingleAsync()).Id);
        Assert.True(enrollment.IsActive);
    }

    [Fact]
    public async Task PaidEnrollment_RejectsUnsupportedManualMethod()
    {
        var course = await SeedCourseAsync(1000m);
        await Assert.ThrowsAsync<VDCBD.API.Common.Exceptions.ApiException>(
            () => _paymentService.RequestEnrollmentAsync(UserId, new InitiatePaymentDto
            {
                CourseId = course.Id, PaymentMethod = "Free", TransactionId = "", PhoneNumber = ""
            }));
        Assert.Empty(await _context.Payments.ToListAsync());
    }

    private static Mock<UserManager<ApplicationUser>> CreateUserManagerMock()
    {
        var userStore = new Mock<IUserStore<ApplicationUser>>();
        var userManager = new Mock<UserManager<ApplicationUser>>(
            userStore.Object, null!, null!, null!, null!, null!, null!, null!, null!);

        userManager.Setup(m => m.FindByIdAsync(UserId)).ReturnsAsync(() => new ApplicationUser
        {
            Id = UserId,
            UserName = "student@vdcbd.com",
            Email = "student@vdcbd.com",
            FullName = "Student User",
            IsActive = true,
            Role = "User"
        });
        userManager.Setup(m => m.GetRolesAsync(It.IsAny<ApplicationUser>())).ReturnsAsync(new List<string> { "User" });
        userManager.Setup(m => m.UpdateAsync(It.IsAny<ApplicationUser>())).ReturnsAsync(IdentityResult.Success);
        userManager.Setup(m => m.RemoveFromRoleAsync(It.IsAny<ApplicationUser>(), "User")).ReturnsAsync(IdentityResult.Success);
        userManager.Setup(m => m.AddToRoleAsync(It.IsAny<ApplicationUser>(), "Student")).ReturnsAsync(IdentityResult.Success);

        return userManager;
    }

    private void SeedUser()
    {
        _context.Users.Add(new ApplicationUser
        {
            Id = UserId,
            UserName = "student@vdcbd.com",
            Email = "student@vdcbd.com",
            FullName = "Student User",
            IsActive = true,
            Role = "User"
        });
        _context.SaveChanges();
    }

    private async Task<Course> SeedCourseAsync(decimal price)
    {
        var course = new Course
        {
            Id = Guid.NewGuid(),
            Title = $"Course {Guid.NewGuid():N}",
            Description = "Characterization course",
            Price = price,
            IsPublished = true
        };
        _context.Courses.Add(course);
        await _context.SaveChangesAsync();
        return course;
    }

    private async Task<Course> SeedCourseWithLessonsAsync(int lessonCount)
    {
        var course = await SeedCourseAsync(price: 1000m);
        var module = new CourseModule
        {
            Id = Guid.NewGuid(),
            CourseId = course.Id,
            Title = "Module 1",
            Order = 1,
            IsPublished = true
        };
        _context.CourseModules.Add(module);

        for (var i = 1; i <= lessonCount; i++)
        {
            _context.VideoLessons.Add(new VideoLesson
            {
                Id = Guid.NewGuid(),
                ModuleId = module.Id,
                Title = $"Lesson {i}",
                VideoUrl = $"https://cdn.example.com/lesson-{i}.mp4",
                Order = i,
                IsPublished = true
            });
        }

        await _context.SaveChangesAsync();
        return course;
    }

    private async Task<PaymentRecord> SeedPaymentAsync(Guid courseId, string transactionId, string status)
    {
        var payment = new PaymentRecord
        {
            Id = Guid.NewGuid(),
            UserId = UserId,
            CourseId = courseId,
            Amount = 2000m,
            Currency = "BDT",
            Status = status,
            TransactionId = transactionId,
            PaymentMethod = "Manual",
            PhoneNumber = "01700000000",
            CreatedAt = DateTime.UtcNow
        };
        _context.Payments.Add(payment);
        await _context.SaveChangesAsync();
        return payment;
    }
}
