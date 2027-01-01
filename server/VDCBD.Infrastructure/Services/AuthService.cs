using System.Security.Cryptography;
using System.Text;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Auth;
using VDCBD.API.Helpers;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System.Net.Http.Json;
using System.Text.Json.Serialization;

namespace VDCBD.API.Services
{
    public class AuthService : IAuthService
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly JwtHelper _jwtHelper;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;
        private readonly AppDbContext? _context;
        private readonly IEmailService? _emailService;
        private readonly IEmailNotificationService? _emailNotificationService;

        public AuthService(
            UserManager<ApplicationUser> userManager,
            RoleManager<IdentityRole> roleManager,
            JwtHelper jwtHelper,
            IHttpClientFactory httpClientFactory,
            IConfiguration configuration,
            AppDbContext? context = null,
            IEmailService? emailService = null,
            IEmailNotificationService? emailNotificationService = null)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _jwtHelper = jwtHelper;
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
            _context = context;
            _emailService = emailService;
            _emailNotificationService = emailNotificationService;
        }

        public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request)
        {
            var existingUser = await _userManager.FindByEmailAsync(request.Email);
            if (existingUser != null)
                throw new ApiException("User already exists.", 400);

            var user = new ApplicationUser
            {
                UserName = request.Email,
                Email = request.Email,
                FullName = request.FullName,
                Role = "User",
                CreatedAt = DateTime.UtcNow
            };

            var result = await _userManager.CreateAsync(user, request.Password);
            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                throw new ApiException($"User creation failed: {errors}", 400);
            }

            if (!await _roleManager.RoleExistsAsync("User"))
                await _roleManager.CreateAsync(new IdentityRole("User"));

            await _userManager.AddToRoleAsync(user, "User");

            var token = _jwtHelper.GenerateToken(user, "User");
            var refreshToken = await GenerateAndSaveRefreshTokenAsync(user.Id);

            if (_emailNotificationService != null)
            {
                var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "https://vdcbd.com";
                var verificationToken = await _userManager.GenerateEmailConfirmationTokenAsync(user);
                await _emailNotificationService.QueueEmailVerificationAsync(user, verificationToken, frontendUrl);
                if (_context != null) await _context.SaveChangesAsync();
            }

            return new AuthResponseDto
            {
                Token = token,
                RefreshToken = refreshToken,
                Email = user.Email ?? string.Empty,
                FullName = user.FullName,
                Role = "User",
                ProfilePictureUrl = user.ProfilePictureUrl
            };
        }

        public async Task<AuthResponseDto> LoginAsync(LoginRequestDto request, string? ipAddress = null, string? userAgent = null)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null)
                throw new ApiException("Invalid credentials.", 401);

            if (!user.IsActive)
                throw new ApiException("Your account has been deactivated. Please contact support.", 403);

            if (await _userManager.IsLockedOutAsync(user))
                throw new ApiException("This account is temporarily locked. Please try again later.", 423);

            var isPasswordValid = await _userManager.CheckPasswordAsync(user, request.Password);
            if (!isPasswordValid)
            {
                await _userManager.AccessFailedAsync(user);
                throw new ApiException("Invalid credentials.", 401);
            }

            await _userManager.ResetAccessFailedCountAsync(user);

            var roles = await _userManager.GetRolesAsync(user);
            var role = roles.Contains("Admin") ? "Admin" : roles.Contains("Student") ? "Student" : roles.Contains("Instructor") ? "Instructor" : "User";

            var token = _jwtHelper.GenerateToken(user, role);
            var refreshToken = await GenerateAndSaveRefreshTokenAsync(user.Id);

            if (_emailNotificationService != null)
            {
                var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";
                await _emailNotificationService.QueueLoginNotificationAsync(user, ipAddress, userAgent, frontendUrl);
                if (_context != null) await _context.SaveChangesAsync();
            }

            return new AuthResponseDto
            {
                Token = token,
                RefreshToken = refreshToken,
                Email = user.Email ?? string.Empty,
                FullName = user.FullName,
                Role = role,
                ProfilePictureUrl = user.ProfilePictureUrl
            };
        }

        public async Task<AuthResponseDto> GoogleLoginAsync(GoogleLoginRequestDto request, string? ipAddress = null, string? userAgent = null)
        {
            if (string.IsNullOrWhiteSpace(request.IdToken))
                throw new ApiException("Invalid Google Authentication token.", 400);

            var googleClientId = _configuration["Authentication:Google:ClientId"];
            if (string.IsNullOrWhiteSpace(googleClientId))
                throw new ApiException("Google login is not configured.", 503);

            var client = _httpClientFactory.CreateClient();
            var tokenInfo = await client.GetFromJsonAsync<GoogleTokenInfo>(
                $"https://oauth2.googleapis.com/tokeninfo?id_token={Uri.EscapeDataString(request.IdToken)}");

            if (tokenInfo == null ||
                !string.Equals(tokenInfo.Audience, googleClientId, StringComparison.Ordinal) ||
                !string.Equals(tokenInfo.EmailVerified, "true", StringComparison.OrdinalIgnoreCase) ||
                string.IsNullOrWhiteSpace(tokenInfo.Email))
            {
                throw new ApiException("Invalid Google Authentication token.", 401);
            }

            var verifiedEmail = tokenInfo.Email;
            var verifiedName = string.IsNullOrWhiteSpace(tokenInfo.Name) ? verifiedEmail : tokenInfo.Name;

            var user = await _userManager.FindByEmailAsync(verifiedEmail);
            var isNewUser = false;
            if (user == null)
            {
                isNewUser = true;
                user = new ApplicationUser
                {
                    UserName = verifiedEmail,
                    Email = verifiedEmail,
                    EmailConfirmed = true,
                    FullName = verifiedName,
                    Role = "User",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };

                var randomPass = Guid.NewGuid().ToString("N") + "aA1!";
                var result = await _userManager.CreateAsync(user, randomPass);
                if (!result.Succeeded)
                {
                    var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                    throw new ApiException($"Google sign-in registration failed: {errors}", 400);
                }

                if (!await _roleManager.RoleExistsAsync("User"))
                    await _roleManager.CreateAsync(new IdentityRole("User"));

                await _userManager.AddToRoleAsync(user, "User");

                if (_emailNotificationService != null)
                {
                    var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";
                    await _emailNotificationService.QueueNewAccountConfirmationAsync(user, frontendUrl);
                }
            }

            if (!user.IsActive)
                throw new ApiException("Your account has been deactivated. Please contact support.", 403);

            var roles = await _userManager.GetRolesAsync(user);
            var role = roles.Contains("Admin") ? "Admin" : roles.Contains("Student") ? "Student" : roles.Contains("Instructor") ? "Instructor" : "User";

            var token = _jwtHelper.GenerateToken(user, role);
            var refreshToken = await GenerateAndSaveRefreshTokenAsync(user.Id);

            if (_emailNotificationService != null && !isNewUser)
            {
                var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";
                await _emailNotificationService.QueueLoginNotificationAsync(user, ipAddress, userAgent, frontendUrl);
                if (_context != null) await _context.SaveChangesAsync();
            }

            return new AuthResponseDto
            {
                Token = token,
                RefreshToken = refreshToken,
                Email = user.Email ?? string.Empty,
                FullName = user.FullName,
                Role = role,
                ProfilePictureUrl = user.ProfilePictureUrl
            };
        }

        public async Task<AuthResponseDto> RefreshTokenAsync(string refreshToken, string? ipAddress = null)
        {
            if (_context == null)
                throw new ApiException("Database context is not available for refresh tokens.", 500);

            if (refreshToken.StartsWith("sha256:", StringComparison.Ordinal))
                throw new ApiException("Invalid refresh token.", 401);

            var tokenHash = HashRefreshToken(refreshToken);
            var existingToken = await _context.RefreshTokens
                .Include(rt => rt.User)
                .FirstOrDefaultAsync(rt => rt.Token == tokenHash || rt.Token == refreshToken);

            if (existingToken == null)
            {
                throw new ApiException("Invalid refresh token.", 401);
            }

            // Compromise detection: if a revoked token is used, someone may have compromised the token family
            if (existingToken.IsRevoked)
            {
                var userTokens = await _context.RefreshTokens
                    .Where(rt => rt.UserId == existingToken.UserId && rt.RevokedAt == null)
                    .ToListAsync();
                foreach (var ut in userTokens)
                {
                    ut.RevokedAt = DateTime.UtcNow;
                    ut.RevokedByIp = ipAddress;
                }
                await _context.SaveChangesAsync();
                throw new ApiException("Refresh token has already been revoked. Please log in again.", 401);
            }

            if (existingToken.IsExpired)
            {
                throw new ApiException("Refresh token has expired. Please log in again.", 401);
            }

            var user = existingToken.User;
            if (user == null || !user.IsActive)
            {
                throw new ApiException("User account is inactive or not found.", 403);
            }

            // Token rotation: revoke current token and generate replacement
            var newRefreshTokenString = _jwtHelper.GenerateRefreshToken();
            existingToken.RevokedAt = DateTime.UtcNow;
            existingToken.RevokedByIp = ipAddress;
            existingToken.Token = tokenHash;
            existingToken.ReplacedByToken = HashRefreshToken(newRefreshTokenString);

            var newRefreshToken = new RefreshToken
            {
                UserId = user.Id,
                Token = HashRefreshToken(newRefreshTokenString),
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(7),
                CreatedByIp = ipAddress
            };
            _context.RefreshTokens.Add(newRefreshToken);
            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                throw new ApiException("Refresh token is no longer valid. Please log in again.", 401);
            }

            var roles = await _userManager.GetRolesAsync(user);
            var role = roles.Contains("Admin") ? "Admin" : roles.Contains("Student") ? "Student" : roles.Contains("Instructor") ? "Instructor" : "User";
            var newJwt = _jwtHelper.GenerateToken(user, role);

            return new AuthResponseDto
            {
                Token = newJwt,
                RefreshToken = newRefreshTokenString,
                Email = user.Email ?? string.Empty,
                FullName = user.FullName,
                Role = role,
                ProfilePictureUrl = user.ProfilePictureUrl
            };
        }

        public async Task<bool> RevokeTokenAsync(string refreshToken, string? ipAddress = null)
        {
            if (_context == null || refreshToken.StartsWith("sha256:", StringComparison.Ordinal)) return false;

            var tokenHash = HashRefreshToken(refreshToken);
            var existingToken = await _context.RefreshTokens
                .FirstOrDefaultAsync(rt => rt.Token == tokenHash || rt.Token == refreshToken);

            if (existingToken == null || !existingToken.IsActive)
                return false;

            existingToken.Token = tokenHash;
            existingToken.RevokedAt = DateTime.UtcNow;
            existingToken.RevokedByIp = ipAddress;
            await _context.SaveChangesAsync();
            return true;
        }

        private static string HashRefreshToken(string token) =>
            "sha256:" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

        private async Task RevokeUserSessionsAsync(string userId)
        {
            if (_context == null) return;
            var tokens = await _context.RefreshTokens
                .Where(t => t.UserId == userId && t.RevokedAt == null)
                .ToListAsync();
            foreach (var token in tokens)
                token.RevokedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        private async Task<string?> GenerateAndSaveRefreshTokenAsync(string userId, string? ipAddress = null)
        {
            if (_context == null) return null;

            var tokenString = _jwtHelper.GenerateRefreshToken();
            var refreshToken = new RefreshToken
            {
                UserId = userId,
                Token = HashRefreshToken(tokenString),
                CreatedAt = DateTime.UtcNow,
                ExpiresAt = DateTime.UtcNow.AddDays(7),
                CreatedByIp = ipAddress
            };

            _context.RefreshTokens.Add(refreshToken);
            await _context.SaveChangesAsync();
            return tokenString;
        }

        public async Task<string> ForgotPasswordAsync(ForgotPasswordRequestDto request)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);

            // Always return a generic message to avoid revealing whether an email is registered
            if (user == null)
                return "If the email is registered, a password reset link will be sent.";

            var token = await _userManager.GeneratePasswordResetTokenAsync(user);
            var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";

            if (_emailNotificationService != null)
            {
                await _emailNotificationService.QueuePasswordResetAsync(user, token, frontendUrl);
                if (_context != null) await _context.SaveChangesAsync();
            }
            else if (_emailService != null)
            {
                var resetLink = $"{frontendUrl.TrimEnd('/')}/auth/reset-password?email={Uri.EscapeDataString(user.Email ?? string.Empty)}&token={Uri.EscapeDataString(token)}";
                await _emailService.SendPasswordResetEmailAsync(user.Email!, user.FullName, resetLink);
            }

            return "If the email is registered, a password reset link will be sent.";
        }

        public async Task<bool> VerifyEmailAsync(VerifyEmailRequestDto request)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null)
                throw new ApiException("Invalid email or verification token.", 400);

            if (user.EmailConfirmed)
                return true;

            var token = request.Token?.Trim() ?? string.Empty;
            var result = await _userManager.ConfirmEmailAsync(user, token);
            if (!result.Succeeded && token.Contains(' '))
            {
                result = await _userManager.ConfirmEmailAsync(user, token.Replace(' ', '+'));
            }

            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                throw new ApiException($"Email verification failed: {errors}", 400);
            }

            user.EmailConfirmed = true;

            // Send official Welcome / Account Confirmation email without any verify prompts
            if (_emailNotificationService != null)
            {
                var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "https://vdcbd.com";
                await _emailNotificationService.QueueNewAccountConfirmationAsync(user, frontendUrl, verificationToken: null);
                if (_context != null) await _context.SaveChangesAsync();
            }

            return true;
        }

        public async Task<string> ResendVerificationEmailAsync(ResendVerificationRequestDto request)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null)
            {
                // Generic response to prevent user enumeration
                return "If your email is registered and unverified, a verification link has been sent.";
            }

            if (user.EmailConfirmed)
            {
                return "If your email is registered and unverified, a verification link has been sent.";
            }

            var token = await _userManager.GenerateEmailConfirmationTokenAsync(user);
            if (_emailNotificationService != null)
            {
                var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";
                await _emailNotificationService.QueueEmailVerificationAsync(user, token, frontendUrl);
                if (_context != null) await _context.SaveChangesAsync();
            }

            return "If your email is registered and unverified, a verification link has been sent.";
        }

        public async Task<string> ResetPasswordAsync(ResetPasswordRequestDto request)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null)
                throw new ApiException("Invalid request.", 400);

            var token = request.Token?.Trim() ?? string.Empty;
            var result = await _userManager.ResetPasswordAsync(user, token, request.NewPassword);
            if (!result.Succeeded && token.Contains(' '))
            {
                result = await _userManager.ResetPasswordAsync(user, token.Replace(' ', '+'), request.NewPassword);
            }
            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                throw new ApiException($"Password reset failed: {errors}", 400);
            }

            await RevokeUserSessionsAsync(user.Id);
            return "Password has been reset successfully.";
        }

        public async Task<bool> ChangePasswordAsync(string userId, ChangePasswordRequestDto request)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                throw new ApiException(errors, 400);
            }

            await RevokeUserSessionsAsync(user.Id);
            return true;
        }

        private sealed class GoogleTokenInfo
        {
            [JsonPropertyName("aud")]
            public string Audience { get; set; } = string.Empty;

            [JsonPropertyName("email")]
            public string Email { get; set; } = string.Empty;

            [JsonPropertyName("email_verified")]
            public string EmailVerified { get; set; } = string.Empty;

            [JsonPropertyName("name")]
            public string Name { get; set; } = string.Empty;
        }
    }
}
