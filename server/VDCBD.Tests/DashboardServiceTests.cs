using System;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using VDCBD.API.Configs;
using VDCBD.API.Models;
using VDCBD.API.Services;
using Xunit;

namespace VDCBD.Tests
{
    public class DashboardServiceTests
    {
        private static AppDbContext GetInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<AppDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;

            return new AppDbContext(options);
        }

        [Fact]
        public async Task GetSummaryAsync_ShouldReturnAccurateCountsAndRecentItems()
        {
            // Arrange
            using var context = GetInMemoryDbContext();

            var now = DateTime.UtcNow;

            var user1 = new ApplicationUser { Id = "u1", UserName = "u1@test.com", FullName = "Shahriar Rahman", CreatedAt = now.AddDays(-2) };
            var user2 = new ApplicationUser { Id = "u2", UserName = "u2@test.com", FullName = "Farzana Nawar", CreatedAt = now.AddDays(-10) };
            context.Users.AddRange(user1, user2);

            var course = new Course { Id = Guid.NewGuid(), Title = "AutoCAD for Civil Engineers", Description = "Desc", Price = 3500 };
            context.Courses.Add(course);

            var enrollment = new Enrollment { Id = Guid.NewGuid(), UserId = user1.Id, CourseId = course.Id, EnrolledAt = now.AddHours(-2) };
            context.Enrollments.Add(enrollment);

            var payment = new PaymentRecord { Id = Guid.NewGuid(), UserId = user1.Id, CourseId = course.Id, Amount = 3500, Status = "Verified", CreatedAt = now.AddHours(-2) };
            context.Payments.Add(payment);

            var seminar = new Seminar { Id = Guid.NewGuid(), Title = "Modern Construction Techniques", DateText = "24 April", TimeText = "10:00 AM", FormUrl = "https://test.com", ScheduledAt = now.AddDays(5), IsActive = true };
            context.Seminars.Add(seminar);

            var blog = new BlogPost { Id = Guid.NewGuid(), Title = "BIM in 2026", Content = "Content", CreatedAt = now };
            context.BlogPosts.Add(blog);

            await context.SaveChangesAsync();

            var service = new DashboardService(context);

            // Act
            var summary = await service.GetSummaryAsync();

            // Assert
            Assert.Equal(2, summary.TotalUsers);
            Assert.Equal(1, summary.TotalCourses);
            Assert.Equal(1, summary.TotalEnrollments);
            Assert.Equal(1, summary.UpcomingSeminarsCount);
            Assert.Equal(1, summary.TotalBlogPosts);

            Assert.Single(summary.RecentEnrollments);
            Assert.Equal("Shahriar Rahman", summary.RecentEnrollments[0].StudentName);
            Assert.Equal("AutoCAD for Civil Engineers", summary.RecentEnrollments[0].CourseTitle);

            Assert.Single(summary.RecentPayments);
            Assert.Equal(3500, summary.RecentPayments[0].Amount);
            Assert.Equal("Verified", summary.RecentPayments[0].Status);

            Assert.Single(summary.UpcomingSeminars);
            Assert.Equal("Modern Construction Techniques", summary.UpcomingSeminars[0].Title);
        }

        [Fact]
        public async Task GetRegistrationAnalyticsAsync_ShouldAggregateByDateWindow()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var now = DateTime.UtcNow;

            context.Users.Add(new ApplicationUser { Id = "u1", UserName = "u1@test.com", FullName = "User 1", CreatedAt = now });
            context.Users.Add(new ApplicationUser { Id = "u2", UserName = "u2@test.com", FullName = "User 2", CreatedAt = now });
            context.Users.Add(new ApplicationUser { Id = "u3", UserName = "u3@test.com", FullName = "User 3", CreatedAt = now.AddDays(-2) });
            await context.SaveChangesAsync();

            var service = new DashboardService(context);

            // Act
            var analytics = await service.GetRegistrationAnalyticsAsync(7);

            // Assert
            Assert.Equal(7, analytics.Count);
            Assert.Equal(2, analytics[^1].Count); // today's count
        }

        [Fact]
        public async Task GetEnrollmentAnalyticsAsync_ShouldAggregateByDateWindow()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var now = DateTime.UtcNow;

            var course = new Course { Id = Guid.NewGuid(), Title = "AutoCAD", Description = "Desc", Price = 3000 };
            context.Courses.Add(course);

            context.Enrollments.Add(new Enrollment { Id = Guid.NewGuid(), UserId = "u1", CourseId = course.Id, EnrolledAt = now });
            context.Enrollments.Add(new Enrollment { Id = Guid.NewGuid(), UserId = "u2", CourseId = course.Id, EnrolledAt = now.AddDays(-1) });
            context.Enrollments.Add(new Enrollment { Id = Guid.NewGuid(), UserId = "u3", CourseId = course.Id, EnrolledAt = now.AddDays(-1) });
            await context.SaveChangesAsync();

            var service = new DashboardService(context);

            // Act
            var analytics = await service.GetEnrollmentAnalyticsAsync(7);

            // Assert
            Assert.Equal(7, analytics.Count);
            Assert.Equal(1, analytics[^1].Count); // today
            Assert.Equal(2, analytics[^2].Count); // yesterday
        }
    }
}
