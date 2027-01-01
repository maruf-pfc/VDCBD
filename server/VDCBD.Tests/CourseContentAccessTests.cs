using Microsoft.EntityFrameworkCore;
using VDCBD.API.Configs;
using VDCBD.API.Models;
using VDCBD.API.Services;
using VDCBD.API.DTOs.Module;
using VDCBD.API.DTOs.Lesson;
using VDCBD.API.Common.Exceptions;

namespace VDCBD.Tests;

public class CourseContentAccessTests
{
    [Theory]
    [InlineData(null, false, false, false)]
    [InlineData("student", false, false, false)]
    [InlineData("student", true, true, false)]
    [InlineData(null, false, true, true)]
    public async Task CourseContent_RespectsPreviewAndEnrollment(string? userId, bool active, bool fullAccess, bool admin = false)
    {
        using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var course = new Course { Id = Guid.NewGuid(), Title = "Course", IsPublished = true };
        db.Courses.Add(course);
        var first = new CourseModule { Id = Guid.NewGuid(), CourseId = course.Id, Title = "Preview", Order = 1, IsPublished = true };
        var second = new CourseModule { Id = Guid.NewGuid(), CourseId = course.Id, Title = "Paid", Order = 2, IsPublished = true };
        db.CourseModules.AddRange(first, second);
        db.VideoLessons.AddRange(
            new VideoLesson { Id = Guid.NewGuid(), ModuleId = first.Id, Title = "Preview", VideoUrl = "preview", IsPublished = true },
            new VideoLesson { Id = Guid.NewGuid(), ModuleId = second.Id, Title = "Paid", VideoUrl = "paid", IsPublished = true },
            new VideoLesson { Id = Guid.NewGuid(), ModuleId = second.Id, Title = "Draft", VideoUrl = "draft", IsPublished = false });
        db.ResourceLinks.Add(new ResourceLink { Id = Guid.NewGuid(), ModuleId = second.Id, Title = "Resource", Url = "private" });
        if (userId != null)
            db.Enrollments.Add(new Enrollment { UserId = userId, CourseId = course.Id, IsActive = active });
        await db.SaveChangesAsync();

        var service = new CourseModuleService(db);
        var modules = (await service.GetModulesByCourseAsync(course.Id, userId, admin)).ToList();
        Assert.Equal("preview", modules[0].VideoLessons.Single().VideoUrl);
        Assert.Equal(fullAccess ? "paid" : "", modules[1].VideoLessons.Single(v => v.Title == "Paid").VideoUrl);
        Assert.Equal(admin ? 2 : 1, modules[1].VideoLessons.Count);
        Assert.Equal(fullAccess ? 1 : 0, modules[1].ResourceLinks.Count);
        var direct = await service.GetModuleByIdAsync(second.Id, userId, admin);
        Assert.Equal(fullAccess ? "paid" : "", direct.VideoLessons.Single(v => v.Title == "Paid").VideoUrl);
    }
    [Fact]
    public async Task Curriculum_RejectsDuplicateReorderIdsAndUnsafeResourceUrls()
    {
        using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var course = new Course { Id = Guid.NewGuid(), Title = "Course" };
        var first = new CourseModule { Id = Guid.NewGuid(), CourseId = course.Id, Title = "First", Order = 1 };
        var second = new CourseModule { Id = Guid.NewGuid(), CourseId = course.Id, Title = "Second", Order = 2 };
        db.Courses.Add(course);
        db.CourseModules.AddRange(first, second);
        await db.SaveChangesAsync();
        var service = new CourseModuleService(db);
        await Assert.ThrowsAsync<ApiException>(() => service.ReorderModulesAsync(new ReorderModulesDto
        {
            CourseId = course.Id, ModuleIds = new() { first.Id, first.Id }
        }));
        Assert.Equal(1, first.Order);
        Assert.Equal(2, second.Order);
        await Assert.ThrowsAsync<ApiException>(() => service.AddResourceLinkAsync(new CreateResourceLinkDto
        {
            ModuleId = first.Id, Title = "Invalid", Url = "javascript:alert(1)"
        }));
        Assert.Empty(await db.ResourceLinks.ToListAsync());
    }
}
