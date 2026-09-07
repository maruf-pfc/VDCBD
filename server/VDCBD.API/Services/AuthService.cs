using VDCBD.API.Common.Exceptions;
using VDCBD.API.DTOs.Auth;
using VDCBD.API.Helpers;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using Microsoft.AspNetCore.Identity;

namespace VDCBD.API.Services
{
    public class AuthService : IAuthService
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly JwtHelper _jwtHelper;

        public AuthService(UserManager<ApplicationUser> userManager, RoleManager<IdentityRole> roleManager, JwtHelper jwtHelper)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _jwtHelper = jwtHelper;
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

            var isPasswordValid = await _userManager.CheckPasswordAsync(user, request.Password);
            if (!isPasswordValid)
                throw new ApiException("Invalid credentials.", 401);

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

            // SECURITY TODO: The IdToken from the client MUST be verified with Google's
            // token verification endpoint before trusting any claims from it.
            // Currently this endpoint trusts the email/name sent by the client body,
            // which allows an attacker to impersonate any Google-authenticated account.
            //
            // Required fix: Call Google's tokeninfo endpoint or use GoogleJsonWebSignature.ValidateAsync()
            // from the Google.Apis.Auth NuGet package to verify the IdToken and extract
            // the email/name from the verified payload instead of the request body.
            //
            // Example:
            //   var payload = await GoogleJsonWebSignature.ValidateAsync(request.IdToken,
            //       new GoogleJsonWebSignature.ValidationSettings { Audience = [clientId] });
            //   var verifiedEmail = payload.Email;
            //   var verifiedName = payload.Name;

            var user = await _userManager.FindByEmailAsync(request.Email);
            if (user == null)
            {
                user = new ApplicationUser
                {
                    UserName = request.Email,
                    Email = request.Email,
                    FullName = request.FullName,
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
    }
}
