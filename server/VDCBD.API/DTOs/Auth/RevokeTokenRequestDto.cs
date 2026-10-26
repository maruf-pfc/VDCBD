using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.DTOs.Auth
{
    public class RevokeTokenRequestDto
    {
        [Required]
        public string RefreshToken { get; set; } = string.Empty;
    }
}
