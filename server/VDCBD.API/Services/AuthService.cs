using VDCBD.API.Common.Exceptions;
using VDCBD.API.DTOs.Auth;
using VDCBD.API.Helpers;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using Microsoft.AspNetCore.Identity;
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

        public AuthService(
            UserManager<ApplicationUser> userManager,
            RoleManager<IdentityRole> roleManager,
            JwtHelper jwtHelper,
            IHttpClientFactory httpClientFactory,
            IConfiguration configuration)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _jwtHelper = jwtHelper;
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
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

            return new AuthResponseDto
            {
                Token = token,
                Email = user.Email ?? string.Empty,
                FullName = user.FullName,
                Role = "User",
                ProfilePictureUrl = user.ProfilePictureUrl
            };
        }

        public async Task<AuthResponseDto> LoginAsync(LoginRequestDto request)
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
            var role = roles.FirstOrDefault() ?? "User";

            var token = _jwtHelper.GenerateToken(user, role);

            return new AuthResponseDto
            {
                Token = token,
                Email = user.Email ?? string.Empty,
                FullName = user.FullName,
                Role = role,
                ProfilePictureUrl = user.ProfilePictureUrl
            };
        }

        public async Task<AuthResponseDto> GoogleLoginAsync(GoogleLoginRequestDto request)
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
            if (user == null)
            {
                user = new ApplicationUser
                {
                    UserName = verifiedEmail,
                    Email = verifiedEmail,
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
            }

            if (!user.IsActive)
                throw new ApiException("Your account has been deactivated. Please contact support.", 403);

            var roles = await _userManager.GetRolesAsync(user);
            var role = roles.FirstOrDefault() ?? "User";

            var token = _jwtHelper.GenerateToken(user, role);

            return new AuthResponseDto
            {
                Token = token,
                Email = user.Email ?? string.Empty,
                FullName = user.FullName,
                Role = role,
                ProfilePictureUrl = user.ProfilePictureUrl
            };
        }

        public async Task<string> ForgotPasswordAsync(ForgotPasswordRequestDto request)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);

            // Always return a generic message to avoid revealing whether an email is registered
            if (user == null)
                return "If the email is registered, a password reset link will be sent.";

            var token = await _userManager.GeneratePasswordResetTokenAsync(user);

            // TODO: Integrate an email service (e.g. SendGrid, Mailgun) to deliver
            // the reset link to the user's email address. The link should include
            // the encoded token and the user's email as query parameters.
            // Example: https://yourdomain.com/reset-password?email={email}&token={encodedToken}

            // DEVELOPMENT NOTE: Token logged at Warning for local testing only.
            // This log line must be removed or guarded by env check before production use.
            // Never log tokens at Information level (they appear in aggregated log services).
            // _logger.LogWarning("Password reset token generated for {Email} (dev only)", user.Email);

            return "If the email is registered, a password reset link will be sent.";
        }

        public async Task<string> ResetPasswordAsync(ResetPasswordRequestDto request)
        {
            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null)
                throw new ApiException("Invalid request.", 400);

            var result = await _userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                throw new ApiException($"Password reset failed: {errors}", 400);
            }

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
