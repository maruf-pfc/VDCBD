using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Moq;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.User;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using VDCBD.API.Services;
using Xunit;

namespace VDCBD.Tests
{
    public class UserServiceTests
    {
        private static AppDbContext CreateInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<AppDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            return new AppDbContext(options);
        }

        private static Mock<UserManager<ApplicationUser>> CreateMockUserManager()
        {
            var store = new Mock<IUserStore<ApplicationUser>>();
            return new Mock<UserManager<ApplicationUser>>(
                store.Object, null!, null!, null!, null!, null!, null!, null!, null!);
        }

        private static Mock<RoleManager<IdentityRole>> CreateMockRoleManager()
        {
            var store = new Mock<IRoleStore<IdentityRole>>();
            return new Mock<RoleManager<IdentityRole>>(
                store.Object, null!, null!, null!, null!);
        }

        [Fact]
        public async Task GetUserSummaryAsync_ReturnsAggregatedCounts()
        {
            // Arrange
            using var context = CreateInMemoryDbContext();
            var mockUserManager = CreateMockUserManager();
            var mockRoleManager = CreateMockRoleManager();
            var mockFileUpload = new Mock<IFileUploadService>();

            context.Users.AddRange(
                new ApplicationUser { Id = "u1", UserName = "s1@test.com", FullName = "Student 1", Role = "Student", IsActive = true, CreatedAt = DateTime.UtcNow.AddDays(-5) },
                new ApplicationUser { Id = "u2", UserName = "s2@test.com", FullName = "Student 2", Role = "Student", IsActive = true, CreatedAt = DateTime.UtcNow.AddDays(-10) },
                new ApplicationUser { Id = "u3", UserName = "i1@test.com", FullName = "Instructor 1", Role = "Instructor", IsActive = true, CreatedAt = DateTime.UtcNow.AddDays(-15) },
                new ApplicationUser { Id = "u4", UserName = "a1@test.com", FullName = "Admin 1", Role = "Admin", IsActive = true, CreatedAt = DateTime.UtcNow.AddDays(-20) }
            );
            await context.SaveChangesAsync();

            var service = new UserService(context, mockUserManager.Object, mockRoleManager.Object, mockFileUpload.Object);

            // Act
            var summary = await service.GetUserSummaryAsync();

            // Assert
            Assert.Equal(4, summary.TotalUsers);
            Assert.Equal(2, summary.StudentCount);
            Assert.Equal(1, summary.InstructorCount);
            Assert.Equal(1, summary.AdminCount);
        }

        [Fact]
        public async Task GetPagedUsersAsync_FiltersBySearchAndRole()
        {
            // Arrange
            using var context = CreateInMemoryDbContext();
            var mockUserManager = CreateMockUserManager();
            var mockRoleManager = CreateMockRoleManager();
            var mockFileUpload = new Mock<IFileUploadService>();

            context.Users.AddRange(
                new ApplicationUser { Id = "u1", UserName = "alice@test.com", Email = "alice@test.com", FullName = "Alice Rahman", Role = "Student", IsActive = true, CreatedAt = DateTime.UtcNow.AddDays(-5) },
                new ApplicationUser { Id = "u2", UserName = "bob@test.com", Email = "bob@test.com", FullName = "Bob Khan", Role = "Instructor", IsActive = true, CreatedAt = DateTime.UtcNow.AddDays(-10) },
                new ApplicationUser { Id = "u3", UserName = "charlie@test.com", Email = "charlie@test.com", FullName = "Charlie Rahman", Role = "Admin", IsActive = false, CreatedAt = DateTime.UtcNow.AddDays(-15) }
            );
            await context.SaveChangesAsync();

            var service = new UserService(context, mockUserManager.Object, mockRoleManager.Object, mockFileUpload.Object);

            // Act: Search for "Rahman" and Role "Student"
            var result = await service.GetPagedUsersAsync(new UserFilterParams
            {
                Search = "Rahman",
                Role = "Student",
                PageNumber = 1,
                PageSize = 10
            });

            // Assert
            var item = Assert.Single(result.Items);
            Assert.Equal("Alice Rahman", item.FullName);
            Assert.Equal("Student", item.Role);
        }

        [Fact]
        public async Task ExportUsersCsvAsync_ReturnsValidCsvBytes()
        {
            // Arrange
            using var context = CreateInMemoryDbContext();
            var mockUserManager = CreateMockUserManager();
            var mockRoleManager = CreateMockRoleManager();
            var mockFileUpload = new Mock<IFileUploadService>();

            context.Users.Add(new ApplicationUser
            {
                Id = "u-export-1",
                UserName = "export@test.com",
                Email = "export@test.com",
                FullName = "Export Tester",
                PhoneNumber = "+8801700000000",
                Role = "Student",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            });
            await context.SaveChangesAsync();

            var service = new UserService(context, mockUserManager.Object, mockRoleManager.Object, mockFileUpload.Object);

            // Act
            var csvBytes = await service.ExportUsersCsvAsync(new UserFilterParams());
            var csvContent = Encoding.UTF8.GetString(csvBytes);

            // Assert
            Assert.NotNull(csvBytes);
            Assert.Contains("User ID,User Code,Full Name,Email,Phone Number,Role,Status,Joined At", csvContent);
            Assert.Contains("Export Tester", csvContent);
            Assert.Contains("export@test.com", csvContent);
            Assert.Contains("+8801700000000", csvContent);
        }

        [Fact]
        public async Task ToggleUserStatusAsync_PreventsDeactivatingLastAdmin()
        {
            // Arrange
            using var context = CreateInMemoryDbContext();
            var mockUserManager = CreateMockUserManager();
            var mockRoleManager = CreateMockRoleManager();
            var mockFileUpload = new Mock<IFileUploadService>();

            var adminUser = new ApplicationUser
            {
                Id = "admin-1",
                UserName = "admin@vdcbd.com",
                Email = "admin@vdcbd.com",
                FullName = "Last Admin",
                Role = "Admin",
                IsActive = true
            };

            mockUserManager.Setup(m => m.FindByIdAsync("admin-1"))
                .ReturnsAsync(adminUser);
            mockUserManager.Setup(m => m.IsInRoleAsync(adminUser, "Admin"))
                .ReturnsAsync(true);
            mockUserManager.Setup(m => m.GetUsersInRoleAsync("Admin"))
                .ReturnsAsync(new List<ApplicationUser> { adminUser });

            var service = new UserService(context, mockUserManager.Object, mockRoleManager.Object, mockFileUpload.Object);

            // Act & Assert: Attempting to deactivate the only active admin should throw ApiException
            await Assert.ThrowsAsync<ApiException>(() => service.ToggleUserStatusAsync("admin-1", false));
        }
    }
}
