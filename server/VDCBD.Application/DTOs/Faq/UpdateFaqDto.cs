using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.DTOs.Faq
{
    public class UpdateFaqDto
    {
        [Required]
        public string Question { get; set; } = string.Empty;

        [Required]
        public string Answer { get; set; } = string.Empty;

        public bool IsPublished { get; set; } = true;
        public int DisplayOrder { get; set; } = 0;
    }
}
