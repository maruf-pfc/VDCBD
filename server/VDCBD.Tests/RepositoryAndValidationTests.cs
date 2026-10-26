using Microsoft.EntityFrameworkCore;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Auth;
using VDCBD.API.DTOs.Payment;
using VDCBD.API.Models;
using VDCBD.API.Repositories;
using VDCBD.API.Validators;

namespace VDCBD.Tests
{
    public class RepositoryAndValidationTests
    {
        private AppDbContext CreateInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<AppDbContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString())
                .Options;

            return new AppDbContext(options);
        }

        [Fact]
        public async Task GenericRepository_AddAndGetById_PersistsEntityCorrectly()
        {
            using var context = CreateInMemoryDbContext();
            var repo = new GenericRepository<Course>(context);

            var course = new Course
            {
                Id = Guid.NewGuid(),
                Title = "ASP.NET Core Architecture",
                Description = "Clean architecture and patterns",
                Price = 99.99m,
                IsPublished = true
            };

            await repo.AddAsync(course);
            await context.SaveChangesAsync();

            var fetched = await repo.GetByIdAsync(course.Id);

            Assert.NotNull(fetched);
            Assert.Equal("ASP.NET Core Architecture", fetched.Title);
            Assert.True(await repo.ExistsAsync(c => c.Title == "ASP.NET Core Architecture"));
            Assert.Equal(1, await repo.CountAsync());
        }

        [Fact]
        public async Task UnitOfWork_RepositoryCaching_ReturnsSameInstancePerType()
        {
            using var context = CreateInMemoryDbContext();
            var uow = new UnitOfWork(context);

            var repo1 = uow.Repository<Course>();
            var repo2 = uow.Repository<Course>();

            Assert.Same(repo1, repo2);
        }

        [Theory]
        [InlineData("", "test@test.com", "pass123", false)]
        [InlineData("Valid Name", "invalid-email", "pass123", false)]
        [InlineData("Valid Name", "test@test.com", "123", false)]
        [InlineData("Valid Name", "test@test.com", "validpass123", true)]
        public void RegisterRequestDtoValidator_ValidatesCorrectly(string fullName, string email, string password, bool expectedValid)
        {
            var validator = new RegisterRequestDtoValidator();
            var dto = new RegisterRequestDto
            {
                FullName = fullName,
                Email = email,
                Password = password
            };

            var result = validator.Validate(dto);
            Assert.Equal(expectedValid, result.IsValid);
        }

        [Theory]
        [InlineData("test@test.com", "password", true)]
        [InlineData("invalid-email", "password", false)]
        [InlineData("", "password", false)]
        [InlineData("test@test.com", "", false)]
        public void LoginRequestDtoValidator_ValidatesCorrectly(string email, string password, bool expectedValid)
        {
            var validator = new LoginRequestDtoValidator();
            var dto = new LoginRequestDto
            {
                Email = email,
                Password = password
            };

            var result = validator.Validate(dto);
            Assert.Equal(expectedValid, result.IsValid);
        }

        [Fact]
        public void InitiatePaymentDtoValidator_FreePayment_DoesNotRequireSenderPhone()
        {
            var validator = new InitiatePaymentDtoValidator();
            var dto = new InitiatePaymentDto
            {
                CourseId = Guid.NewGuid(),
                PaymentMethod = "Free",
                PhoneNumber = "",
                TransactionId = ""
            };

            var result = validator.Validate(dto);
            Assert.True(result.IsValid);
        }

        [Fact]
        public void InitiatePaymentDtoValidator_ManualBkash_RequiresPhoneAndTransactionId()
        {
            var validator = new InitiatePaymentDtoValidator();
            var dto = new InitiatePaymentDto
            {
                CourseId = Guid.NewGuid(),
                PaymentMethod = "bKash",
                PhoneNumber = "",
                TransactionId = ""
            };

            var result = validator.Validate(dto);
            Assert.False(result.IsValid);
            Assert.Contains(result.Errors, e => e.PropertyName == nameof(InitiatePaymentDto.PhoneNumber));
            Assert.Contains(result.Errors, e => e.PropertyName == nameof(InitiatePaymentDto.TransactionId));
        }
    }
}
