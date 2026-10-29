using Microsoft.EntityFrameworkCore;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Seminar;
using VDCBD.API.Services;
using Xunit;

namespace VDCBD.Tests
{
    public class SeminarServiceTests
    {
        private AppDbContext GetInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<AppDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;

            return new AppDbContext(options);
        }

        [Fact]
        public async Task CreateAsync_ShouldAddSeminarAndReturnDto()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new SeminarService(context);
            var createDto = new CreateSeminarDto
            {
                Title = "Test Mastercourse",
                TitleBn = "টেস্ট মাস্টারকোর্স",
                DateText = "15 August 2026",
                DateTextBn = "১৫ আগস্ট ২০২৬",
                TimeText = "9:00 PM",
                TimeTextBn = "৯:০০ PM",
                Location = "ONLINE",
                IsFree = true,
                FormUrl = "https://docs.google.com/forms/d/e/sample/viewform",
                IsActive = true,
                DisplayOrder = 1
            };

            // Act
            var result = await service.CreateAsync(createDto);

            // Assert
            Assert.NotNull(result);
            Assert.NotEqual(Guid.Empty, result.Id);
            Assert.Equal("Test Mastercourse", result.Title);
            Assert.Equal("https://docs.google.com/forms/d/e/sample/viewform", result.FormUrl);
            Assert.True(result.IsFree);
            Assert.True(result.IsActive);

            var dbSeminar = await context.Seminars.FindAsync(result.Id);
            Assert.NotNull(dbSeminar);
        }

        [Fact]
        public async Task GetAllAsync_ShouldReturnActiveSeminarsOnlyWhenRequested()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new SeminarService(context);

            await service.CreateAsync(new CreateSeminarDto
            {
                Title = "Active Seminar",
                DateText = "10 July 2026",
                TimeText = "8:00 PM",
                FormUrl = "https://forms.gle/active",
                IsActive = true,
                DisplayOrder = 1
            });

            await service.CreateAsync(new CreateSeminarDto
            {
                Title = "Inactive Seminar",
                DateText = "12 July 2026",
                TimeText = "9:00 PM",
                FormUrl = "https://forms.gle/inactive",
                IsActive = false,
                DisplayOrder = 2
            });

            // Act
            var activeOnlyList = await service.GetAllAsync(activeOnly: true);
            var allList = await service.GetAllAsync(activeOnly: false);

            // Assert
            Assert.Single(activeOnlyList);
            Assert.Equal("Active Seminar", activeOnlyList.First().Title);
            Assert.Equal(2, allList.Count());
        }

        [Fact]
        public async Task GetByIdAsync_ShouldReturnCorrectSeminar()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new SeminarService(context);

            var created = await service.CreateAsync(new CreateSeminarDto
            {
                Title = "Target Seminar",
                DateText = "20 July 2026",
                TimeText = "9:00 PM",
                FormUrl = "https://forms.gle/target",
                IsActive = true
            });

            // Act
            var result = await service.GetByIdAsync(created.Id);

            // Assert
            Assert.NotNull(result);
            Assert.Equal("Target Seminar", result.Title);
        }

        [Fact]
        public async Task UpdateAsync_ShouldModifyExistingSeminar()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new SeminarService(context);

            var created = await service.CreateAsync(new CreateSeminarDto
            {
                Title = "Old Title",
                DateText = "10 July 2026",
                TimeText = "8:00 PM",
                FormUrl = "https://forms.gle/old",
                IsActive = true
            });

            var updateDto = new UpdateSeminarDto
            {
                Title = "Updated Title",
                DateText = "15 July 2026",
                TimeText = "10:00 PM",
                FormUrl = "https://forms.gle/new-link",
                IsFree = false,
                IsActive = true,
                DisplayOrder = 5
            };

            // Act
            var updated = await service.UpdateAsync(created.Id, updateDto);

            // Assert
            Assert.Equal("Updated Title", updated.Title);
            Assert.Equal("https://forms.gle/new-link", updated.FormUrl);
            Assert.False(updated.IsFree);
            Assert.Equal(5, updated.DisplayOrder);
        }

        [Fact]
        public async Task DeleteAsync_ShouldRemoveSeminar()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new SeminarService(context);

            var created = await service.CreateAsync(new CreateSeminarDto
            {
                Title = "To Be Deleted",
                DateText = "10 July 2026",
                TimeText = "8:00 PM",
                FormUrl = "https://forms.gle/delete",
                IsActive = true
            });

            // Act
            var deleted = await service.DeleteAsync(created.Id);

            // Assert
            Assert.True(deleted);
            var remaining = await service.GetAllAsync(activeOnly: false);
            Assert.Empty(remaining);
        }

        [Fact]
        public async Task GetSummaryAsync_ShouldCalculateAccurateStatusCounts()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new SeminarService(context);

            await service.CreateAsync(new CreateSeminarDto
            {
                Title = "Upcoming Seminar",
                DateText = "Apr 24, 2025",
                TimeText = "10:00 AM",
                FormUrl = "https://vdcbd.com/s1",
                Status = "Upcoming"
            });
            await service.CreateAsync(new CreateSeminarDto
            {
                Title = "Completed Seminar",
                DateText = "Jan 18, 2025",
                TimeText = "02:00 PM",
                FormUrl = "https://vdcbd.com/s2",
                Status = "Completed"
            });
            await service.CreateAsync(new CreateSeminarDto
            {
                Title = "Cancelled Seminar",
                DateText = "Dec 12, 2024",
                TimeText = "03:00 PM",
                FormUrl = "https://vdcbd.com/s3",
                Status = "Cancelled"
            });

            // Act
            var summary = await service.GetSummaryAsync();

            // Assert
            Assert.NotNull(summary);
            Assert.Equal(3, summary.TotalSeminars);
            Assert.Equal(1, summary.UpcomingCount);
            Assert.Equal(1, summary.CompletedCount);
            Assert.Equal(1, summary.CancelledCount);
            Assert.NotEmpty(summary.TotalSparkline);
        }

        [Fact]
        public async Task GetFilteredAsync_ShouldApplyStatusAndSearchFiltersWithPagination()
        {
            // Arrange
            using var context = GetInMemoryDbContext();
            var service = new SeminarService(context);

            await service.CreateAsync(new CreateSeminarDto
            {
                Title = "BIM for Infrastructure",
                Description = "Practical application and case studies",
                DateText = "May 05, 2025",
                TimeText = "11:00 AM",
                Location = "Online (Zoom)",
                SeminarType = "Online",
                Status = "Upcoming",
                FormUrl = "https://vdcbd.com/s1"
            });
            await service.CreateAsync(new CreateSeminarDto
            {
                Title = "Sustainable Building Design",
                Description = "Green solutions",
                DateText = "Apr 28, 2025",
                TimeText = "02:00 PM",
                Location = "VDCBD Office",
                SeminarType = "Hybrid",
                Status = "Upcoming",
                FormUrl = "https://vdcbd.com/s2"
            });
            await service.CreateAsync(new CreateSeminarDto
            {
                Title = "Structural Design Basics",
                Description = "Fundamentals and real-world examples",
                DateText = "Jan 05, 2025",
                TimeText = "11:00 AM",
                Location = "Online (Zoom)",
                SeminarType = "Online",
                Status = "Completed",
                FormUrl = "https://vdcbd.com/s3"
            });

            // Act 1: Filter by status 'Upcoming'
            var upcomingOnly = await service.GetFilteredAsync(new SeminarFilterParams { Status = "Upcoming", PageSize = 10 });
            // Act 2: Filter by search 'BIM'
            var bimSearch = await service.GetFilteredAsync(new SeminarFilterParams { Search = "BIM", PageSize = 10 });
            // Act 3: Filter by type 'Hybrid'
            var hybridType = await service.GetFilteredAsync(new SeminarFilterParams { Type = "Hybrid", PageSize = 10 });

            // Assert
            Assert.Equal(2, upcomingOnly.TotalCount);
            Assert.Equal(1, bimSearch.TotalCount);
            Assert.Equal("BIM for Infrastructure", bimSearch.Items.First().Title);
            Assert.Equal(1, hybridType.TotalCount);
            Assert.Equal("Sustainable Building Design", hybridType.Items.First().Title);
        }
    }
}
