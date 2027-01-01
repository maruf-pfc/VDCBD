using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Moq;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.DTOs.Auth;
using VDCBD.API.Helpers;
using VDCBD.API.Models;
using VDCBD.API.Services;
using Microsoft.EntityFrameworkCore;
using VDCBD.API.Configs;
using VDCBD.API.Interfaces;
using Xunit;

namespace VDCBD.Tests
{
    public class AuthServiceTests : IDisposable
    {
        private readonly Mock<UserManager<ApplicationUser>> _mockUserManager;
        private readonly Mock<RoleManager<IdentityRole>> _mockRoleManager;
        private readonly Mock<IEmailService> _mockEmailService;
        private readonly AppDbContext _context;
        private readonly JwtHelper _jwtHelper;
        private readonly AuthService _authService;
        private readonly List<ApplicationUser> _usersList;

        public AuthServiceTests()
        {
            _usersList = new List<ApplicationUser>();

            var dbOptions = new DbContextOptionsBuilder<AppDbContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString())
                .Options;
            _context = new AppDbContext(dbOptions);
            _mockEmailService = new Mock<IEmailService>();

            // Mock User Store & User Manager
            var userStoreMock = new Mock<IUserStore<ApplicationUser>>();
            _mockUserManager = new Mock<UserManager<ApplicationUser>>(
                userStoreMock.Object, null!, null!, null!, null!, null!, null!, null!, null!);

            // Mock Role Store & Role Manager
            var roleStoreMock = new Mock<IRoleStore<IdentityRole>>();
            _mockRoleManager = new Mock<RoleManager<IdentityRole>>(
                roleStoreMock.Object, null!, null!, null!, null!);

            _mockUserManager.Setup(m => m.IsLockedOutAsync(It.IsAny<ApplicationUser>())).ReturnsAsync(false);
            _mockUserManager.Setup(m => m.AccessFailedAsync(It.IsAny<ApplicationUser>())).ReturnsAsync(IdentityResult.Success);
            _mockUserManager.Setup(m => m.ResetAccessFailedCountAsync(It.IsAny<ApplicationUser>())).ReturnsAsync(IdentityResult.Success);

            // Mock Configuration for JwtHelper
            var inMemorySettings = new Dictionary<string, string?> {
                {"Jwt:Key", "SuperSecretKeyForVictoryTechnologiesAndConstruction123!"},
                {"Jwt:Issuer", "VDCBD.API"},
                {"Jwt:Audience", "VDCBD.Client"},
                {"Jwt:DurationInMinutes", "60"},
                {"Authentication:Google:ClientId", "google-client-id"}
            };
            IConfiguration configuration = new ConfigurationBuilder()
                .AddInMemoryCollection(inMemorySettings)
                .Build();

            _jwtHelper = new JwtHelper(configuration);
            _authService = new AuthService(
                _mockUserManager.Object,
                _mockRoleManager.Object,
                _jwtHelper,
                CreateHttpClientFactory(),
                configuration,
                _context,
                _mockEmailService.Object);
        }

        public void Dispose() => _context.Dispose();

        [Fact]
        public async Task LoginAsync_WithValidCredentials_ReturnsAuthResponse()
        {
            // Arrange
            var testUser = new ApplicationUser
            {
                Email = "test@example.com",
                UserName = "test@example.com",
                FullName = "Test User",
                IsActive = true
            };

            _mockUserManager.Setup(m => m.FindByEmailAsync("test@example.com"))
                .ReturnsAsync(testUser);
            _mockUserManager.Setup(m => m.CheckPasswordAsync(testUser, "Password123!"))
                .ReturnsAsync(true);
            _mockUserManager.Setup(m => m.GetRolesAsync(testUser))
                .ReturnsAsync(new List<string> { "User" });

            var loginRequest = new LoginRequestDto
            {
                Email = "test@example.com",
                Password = "Password123!"
            };

            // Act
            var result = await _authService.LoginAsync(loginRequest);

            // Assert
            Assert.NotNull(result);
            Assert.Equal("test@example.com", result.Email);
            Assert.Equal("Test User", result.FullName);
            Assert.Equal("User", result.Role);
            Assert.False(string.IsNullOrEmpty(result.Token));
        }

        [Fact]
        public async Task LoginAsync_WithInactiveUser_ThrowsForbiddenException()
        {
            // Arrange
            var testUser = new ApplicationUser
            {
                Email = "inactive@example.com",
                UserName = "inactive@example.com",
                FullName = "Inactive User",
                IsActive = false
            };

            _mockUserManager.Setup(m => m.FindByEmailAsync("inactive@example.com"))
                .ReturnsAsync(testUser);
            _mockUserManager.Setup(m => m.CheckPasswordAsync(testUser, "Password123!"))
                .ReturnsAsync(true);

            var loginRequest = new LoginRequestDto
            {
                Email = "inactive@example.com",
                Password = "Password123!"
            };

            // Act & Assert
            var exception = await Assert.ThrowsAsync<ApiException>(() => _authService.LoginAsync(loginRequest));
            Assert.Equal(403, exception.StatusCode);
            Assert.Contains("deactivated", exception.Message);
        }

        [Fact]
        public async Task LoginAsync_WithLockedUser_ThrowsLockedException()
        {
            var testUser = new ApplicationUser
            {
                Email = "locked@example.com",
                UserName = "locked@example.com",
                FullName = "Locked User",
                IsActive = true
            };

            _mockUserManager.Setup(m => m.FindByEmailAsync("locked@example.com"))
                .ReturnsAsync(testUser);
            _mockUserManager.Setup(m => m.IsLockedOutAsync(testUser))
                .ReturnsAsync(true);

            var exception = await Assert.ThrowsAsync<ApiException>(() => _authService.LoginAsync(new LoginRequestDto
            {
                Email = "locked@example.com",
                Password = "Password123!"
            }));

            Assert.Equal(423, exception.StatusCode);
            Assert.Contains("locked", exception.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact]
        public async Task GoogleLoginAsync_NewUser_RegistersAndReturnsToken()
        {
            // Arrange
            _mockUserManager.Setup(m => m.FindByEmailAsync("google@example.com"))
                .ReturnsAsync((ApplicationUser?)null);

            _mockUserManager.Setup(m => m.CreateAsync(It.IsAny<ApplicationUser>(), It.IsAny<string>()))
                .ReturnsAsync(IdentityResult.Success);

            _mockRoleManager.Setup(r => r.RoleExistsAsync("User"))
                .ReturnsAsync(true);

            _mockUserManager.Setup(m => m.AddToRoleAsync(It.IsAny<ApplicationUser>(), "User"))
                .ReturnsAsync(IdentityResult.Success);

            _mockUserManager.Setup(m => m.GetRolesAsync(It.IsAny<ApplicationUser>()))
                .ReturnsAsync(new List<string> { "User" });

            var googleRequest = new GoogleLoginRequestDto
            {
                Email = "attacker@example.com",
                FullName = "Attacker Supplied Name",
                IdToken = "valid-google-oauth-token-12345"
            };

            // Act
            var result = await _authService.GoogleLoginAsync(googleRequest);

            // Assert
            Assert.NotNull(result);
            Assert.Equal("google@example.com", result.Email);
            Assert.Equal("Google User", result.FullName);
            Assert.Equal("User", result.Role);
            Assert.False(string.IsNullOrEmpty(result.Token));
        }

        [Fact]
        public async Task GoogleLoginAsync_EmptyToken_ThrowsBadRequest()
        {
            // Arrange
            var googleRequest = new GoogleLoginRequestDto
            {
                Email = "google@example.com",
                FullName = "Google User",
                IdToken = ""
            };

            // Act & Assert
            var exception = await Assert.ThrowsAsync<ApiException>(() => _authService.GoogleLoginAsync(googleRequest));
            Assert.Equal(400, exception.StatusCode);
            Assert.Contains("Invalid Google", exception.Message);
        }

        private static IHttpClientFactory CreateHttpClientFactory()
        {
            var handler = new StubHttpMessageHandler();
            var client = new HttpClient(handler);
            var factory = new Mock<IHttpClientFactory>();
            factory.Setup(f => f.CreateClient(It.IsAny<string>())).Returns(client);
            return factory.Object;
        }

        private sealed class StubHttpMessageHandler : HttpMessageHandler
        {
            protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            {
                var json = """
                {
                  "aud": "google-client-id",
                  "email": "google@example.com",
                  "email_verified": "true",
                  "name": "Google User"
                }
                """;

                return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
                {
                    Content = new StringContent(json, Encoding.UTF8, "application/json")
                });
            }
        }

        [Fact]
        public async Task ChangePasswordAsync_WithValidCredentials_ReturnsTrue()
        {
            // Arrange
            var testUser = new ApplicationUser
            {
                Id = "user-123",
                Email = "user@example.com",
                UserName = "user@example.com"
            };

            _mockUserManager.Setup(m => m.FindByIdAsync("user-123"))
                .ReturnsAsync(testUser);

            _mockUserManager.Setup(m => m.ChangePasswordAsync(testUser, "OldPassword123!", "NewPassword123!"))
                .ReturnsAsync(IdentityResult.Success);

            var request = new ChangePasswordRequestDto
            {
                CurrentPassword = "OldPassword123!",
                NewPassword = "NewPassword123!"
            };

            // Act
            var result = await _authService.ChangePasswordAsync("user-123", request);

            // Assert
            Assert.True(result);
        }

        [Fact]
        public async Task ChangePasswordAsync_UserNotFound_ThrowsNotFoundException()
        {
            // Arrange
            _mockUserManager.Setup(m => m.FindByIdAsync("non-existent-user"))
                .ReturnsAsync((ApplicationUser?)null);

            var request = new ChangePasswordRequestDto
            {
                CurrentPassword = "OldPassword123!",
                NewPassword = "NewPassword123!"
            };

            // Act & Assert
            await Assert.ThrowsAsync<NotFoundException>(() => _authService.ChangePasswordAsync("non-existent-user", request));
        }

        [Fact]
        public async Task ChangePasswordAsync_InvalidCurrentPassword_ThrowsApiException()
        {
            // Arrange
            var testUser = new ApplicationUser
            {
                Id = "user-123",
                Email = "user@example.com",
                UserName = "user@example.com"
            };

            _mockUserManager.Setup(m => m.FindByIdAsync("user-123"))
                .ReturnsAsync(testUser);

            var identityError = new IdentityError { Description = "Incorrect password." };
            _mockUserManager.Setup(m => m.ChangePasswordAsync(testUser, "WrongPassword123!", "NewPassword123!"))
                .ReturnsAsync(IdentityResult.Failed(identityError));

            var request = new ChangePasswordRequestDto
            {
                CurrentPassword = "WrongPassword123!",
                NewPassword = "NewPassword123!"
            };

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ApiException>(() => _authService.ChangePasswordAsync("user-123", request));
            Assert.Equal(400, ex.StatusCode);
            Assert.Contains("Incorrect password", ex.Message);
        }

        [Fact]
        public async Task ForgotPasswordAsync_UserExists_SendsEmailWithResetLink()
        {
            // Arrange
            var user = new ApplicationUser
            {
                Id = "reset-user-id",
                Email = "learner@vdcbd.com",
                UserName = "learner@vdcbd.com",
                FullName = "Learner User"
            };

            _mockUserManager.Setup(m => m.FindByEmailAsync("learner@vdcbd.com"))
                .ReturnsAsync(user);
            _mockUserManager.Setup(m => m.GeneratePasswordResetTokenAsync(user))
                .ReturnsAsync("sample-reset-token-xyz");

            // Act
            var result = await _authService.ForgotPasswordAsync(new ForgotPasswordRequestDto
            {
                Email = "learner@vdcbd.com"
            });

            // Assert
            Assert.Equal("If the email is registered, a password reset link will be sent.", result);
            _mockEmailService.Verify(e => e.SendPasswordResetEmailAsync(
                "learner@vdcbd.com",
                "Learner User",
                It.Is<string>(link => link.Contains("token=sample-reset-token-xyz") && link.Contains("email=learner%40vdcbd.com"))
            ), Times.Once);
        }

        [Fact]
        public async Task RefreshTokenAsync_ValidActiveToken_RotatesTokenAndReturnsNewAuthResponse()
        {
            // Arrange
            var user = new ApplicationUser
            {
                Id = "student-1",
                Email = "student@vdcbd.com",
                FullName = "Student One",
                Role = "Student",
                IsActive = true
            };
            _context.Users.Add(user);

            var oldRefreshToken = new RefreshToken
            {
                UserId = user.Id,
                Token = "valid-refresh-token-123",
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(7)
            };
            _context.RefreshTokens.Add(oldRefreshToken);
            await _context.SaveChangesAsync();

            _mockUserManager.Setup(m => m.GetRolesAsync(It.IsAny<ApplicationUser>()))
                .ReturnsAsync(new List<string> { "Student" });

            // Act
            var result = await _authService.RefreshTokenAsync("valid-refresh-token-123", "127.0.0.1");

            // Assert
            Assert.NotNull(result);
            Assert.NotEmpty(result.Token);
            Assert.NotEmpty(result.RefreshToken!);
            Assert.NotEqual("valid-refresh-token-123", result.RefreshToken);

            // Old token should be revoked
            var updatedOldToken = await _context.RefreshTokens.FirstAsync(rt => rt.Id == oldRefreshToken.Id);
            Assert.NotNull(updatedOldToken.RevokedAt);
            Assert.Equal("127.0.0.1", updatedOldToken.RevokedByIp);
            Assert.NotEqual(result.RefreshToken, updatedOldToken.ReplacedByToken);
            Assert.StartsWith("sha256:", updatedOldToken.Token);

            // New token should be active in DB
            var newDbToken = await _context.RefreshTokens.FirstAsync(rt => rt.Id != oldRefreshToken.Id);
            Assert.True(newDbToken.IsActive);
            Assert.StartsWith("sha256:", newDbToken.Token);
            Assert.Equal(newDbToken.Token, updatedOldToken.ReplacedByToken);
            Assert.NotEqual(result.RefreshToken, newDbToken.Token);
            await Assert.ThrowsAsync<ApiException>(() => _authService.RefreshTokenAsync(newDbToken.Token));
            var next = await _authService.RefreshTokenAsync(result.RefreshToken!);
            Assert.NotEqual(result.RefreshToken, next.RefreshToken);
        }

        [Fact]
        public async Task RefreshTokenAsync_RevokedTokenReused_TriggersCompromiseDetectionAndRevokesAllDescendants()
        {
            // Arrange
            var user = new ApplicationUser
            {
                Id = "student-comp",
                Email = "comp@vdcbd.com",
                FullName = "Compromised User",
                Role = "Student",
                IsActive = true
            };
            _context.Users.Add(user);

            var compromisedToken = new RefreshToken
            {
                UserId = user.Id,
                Token = "already-revoked-token",
                CreatedAt = DateTime.UtcNow.AddDays(-2),
                ExpiresAt = DateTime.UtcNow.AddDays(5),
                RevokedAt = DateTime.UtcNow.AddDays(-1)
            };

            var activeSiblingToken = new RefreshToken
            {
                UserId = user.Id,
                Token = "active-descendant-token",
                CreatedAt = DateTime.UtcNow.AddDays(-1),
                ExpiresAt = DateTime.UtcNow.AddDays(6)
            };

            _context.RefreshTokens.AddRange(compromisedToken, activeSiblingToken);
            await _context.SaveChangesAsync();

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ApiException>(() => _authService.RefreshTokenAsync("already-revoked-token", "192.168.1.1"));
            Assert.Equal(401, ex.StatusCode);

            // Active sibling token should have been revoked by compromise detection!
            var sibling = await _context.RefreshTokens.FirstAsync(rt => rt.Token == "active-descendant-token");
            Assert.NotNull(sibling.RevokedAt);
        }

        [Fact]
        public async Task RevokeTokenAsync_ActiveToken_MarksTokenRevoked()
        {
            // Arrange
            var token = new RefreshToken
            {
                UserId = "user-revoke",
                Token = "token-to-revoke",
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(7)
            };
            _context.RefreshTokens.Add(token);
            await _context.SaveChangesAsync();

            // Act
            var success = await _authService.RevokeTokenAsync("token-to-revoke", "10.0.0.1");

            // Assert
            Assert.True(success);
            var dbToken = await _context.RefreshTokens.FirstAsync(rt => rt.Id == token.Id);
            Assert.NotNull(dbToken.RevokedAt);
            Assert.Equal("10.0.0.1", dbToken.RevokedByIp);
        }
    }
}
