using VDCBD.API.Common;
using VDCBD.API.DTOs.Auth;
using VDCBD.API.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpPost("register")]
        [EnableRateLimiting("auth-email")]
        public async Task<ActionResult<ApiResponse<AuthResponseDto>>> Register([FromBody] RegisterRequestDto request)
        {
            var result = await _authService.RegisterAsync(request);
            return Ok(ApiResponse<AuthResponseDto>.SuccessResponse(result, "User registered successfully."));
        }

        [HttpPost("login")]
        [EnableRateLimiting("auth-strict")]
        public async Task<ActionResult<ApiResponse<AuthResponseDto>>> Login([FromBody] LoginRequestDto request)
        {
            var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
            var userAgent = HttpContext.Request.Headers.UserAgent.ToString();
            var result = await _authService.LoginAsync(request, ip, userAgent);
            return Ok(ApiResponse<AuthResponseDto>.SuccessResponse(result, "Login successful."));
        }

        [HttpPost("google-login")]
        [EnableRateLimiting("auth-strict")]
        public async Task<ActionResult<ApiResponse<AuthResponseDto>>> GoogleLogin([FromBody] GoogleLoginRequestDto request)
        {
            var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
            var userAgent = HttpContext.Request.Headers.UserAgent.ToString();
            var result = await _authService.GoogleLoginAsync(request, ip, userAgent);
            return Ok(ApiResponse<AuthResponseDto>.SuccessResponse(result, "Google Sign-In successful."));
        }

        [HttpPost("verify-email")]
        [EnableRateLimiting("auth-strict")]
        public async Task<ActionResult<ApiResponse<bool>>> VerifyEmail([FromBody] VerifyEmailRequestDto request)
        {
            var result = await _authService.VerifyEmailAsync(request);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Email verified successfully."));
        }

        [HttpPost("resend-verification")]
        [EnableRateLimiting("auth-email")]
        public async Task<ActionResult<ApiResponse<string>>> ResendVerification([FromBody] ResendVerificationRequestDto request)
        {
            var result = await _authService.ResendVerificationEmailAsync(request);
            return Ok(ApiResponse<string>.SuccessResponse(result));
        }

        [HttpPost("forgot-password")]
        [EnableRateLimiting("auth-email")]
        public async Task<ActionResult<ApiResponse<string>>> ForgotPassword([FromBody] ForgotPasswordRequestDto request)
        {
            var result = await _authService.ForgotPasswordAsync(request);
            return Ok(ApiResponse<string>.SuccessResponse(result));
        }

        [HttpPost("reset-password")]
        [EnableRateLimiting("auth-strict")]
        public async Task<ActionResult<ApiResponse<string>>> ResetPassword([FromBody] ResetPasswordRequestDto request)
        {
            var result = await _authService.ResetPasswordAsync(request);
            return Ok(ApiResponse<string>.SuccessResponse(result));
        }

        [HttpPost("change-password")]
        [Microsoft.AspNetCore.Authorization.Authorize]
        public async Task<ActionResult<ApiResponse<bool>>> ChangePassword([FromBody] ChangePasswordRequestDto request)
        {
            var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(ApiResponse<bool>.FailureResponse("User not authenticated."));

            var result = await _authService.ChangePasswordAsync(userId, request);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Password changed successfully."));
        }

        [HttpPost("refresh-token")]
        [EnableRateLimiting("auth-strict")]
        public async Task<ActionResult<ApiResponse<AuthResponseDto>>> RefreshToken([FromBody] RefreshTokenRequestDto request)
        {
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();
            var result = await _authService.RefreshTokenAsync(request.RefreshToken, ipAddress);
            return Ok(ApiResponse<AuthResponseDto>.SuccessResponse(result, "Token refreshed successfully."));
        }

        [HttpPost("revoke-token")]
        [EnableRateLimiting("auth-strict")]
        public async Task<ActionResult<ApiResponse<bool>>> RevokeToken([FromBody] RevokeTokenRequestDto request)
        {
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();
            var result = await _authService.RevokeTokenAsync(request.RefreshToken, ipAddress);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Token revoked successfully."));
        }
    }
}
