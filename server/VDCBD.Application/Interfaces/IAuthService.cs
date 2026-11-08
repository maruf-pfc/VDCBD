using VDCBD.API.DTOs.Auth;

namespace VDCBD.API.Interfaces
{
    public interface IAuthService
    {
        Task<AuthResponseDto> RegisterAsync(RegisterRequestDto request);
        Task<AuthResponseDto> LoginAsync(LoginRequestDto request, string? ipAddress = null, string? userAgent = null);
        Task<AuthResponseDto> GoogleLoginAsync(GoogleLoginRequestDto request, string? ipAddress = null, string? userAgent = null);
        Task<string> ForgotPasswordAsync(ForgotPasswordRequestDto request);
        Task<string> ResetPasswordAsync(ResetPasswordRequestDto request);
        Task<bool> ChangePasswordAsync(string userId, ChangePasswordRequestDto request);
        Task<AuthResponseDto> RefreshTokenAsync(string refreshToken, string? ipAddress = null);
        Task<bool> RevokeTokenAsync(string refreshToken, string? ipAddress = null);
        Task<bool> VerifyEmailAsync(VerifyEmailRequestDto request);
        Task<string> ResendVerificationEmailAsync(ResendVerificationRequestDto request);
    }
}
