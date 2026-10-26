using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.DTOs.Seminar
{
    public class CreateSeminarDto
    {
        [Required(ErrorMessage = "Title is required")]
        public string Title { get; set; } = string.Empty;
        public string? TitleBn { get; set; }

        [Required(ErrorMessage = "Date text is required")]
        public string DateText { get; set; } = string.Empty;
        public string? DateTextBn { get; set; }

        [Required(ErrorMessage = "Time text is required")]
        public string TimeText { get; set; } = string.Empty;
        public string? TimeTextBn { get; set; }

        public DateTime? ScheduledAt { get; set; }

        public string Location { get; set; } = "ONLINE";
        public string? LocationBn { get; set; }

        public bool IsFree { get; set; } = true;

        [Required(ErrorMessage = "Google Form URL is required")]
        [Url(ErrorMessage = "Must be a valid URL")]
        public string FormUrl { get; set; } = string.Empty;

        public string? StatusText { get; set; }
        public string? StatusTextBn { get; set; }

        public bool IsActive { get; set; } = true;
        public int DisplayOrder { get; set; } = 0;
    }

    public class UpdateSeminarDto
    {
        [Required(ErrorMessage = "Title is required")]
        public string Title { get; set; } = string.Empty;
        public string? TitleBn { get; set; }

        [Required(ErrorMessage = "Date text is required")]
        public string DateText { get; set; } = string.Empty;
        public string? DateTextBn { get; set; }

        [Required(ErrorMessage = "Time text is required")]
        public string TimeText { get; set; } = string.Empty;
        public string? TimeTextBn { get; set; }

        public DateTime? ScheduledAt { get; set; }

        public string Location { get; set; } = "ONLINE";
        public string? LocationBn { get; set; }

        public bool IsFree { get; set; } = true;

        [Required(ErrorMessage = "Google Form URL is required")]
        [Url(ErrorMessage = "Must be a valid URL")]
        public string FormUrl { get; set; } = string.Empty;

        public string? StatusText { get; set; }
        public string? StatusTextBn { get; set; }

        public bool IsActive { get; set; } = true;
        public int DisplayOrder { get; set; } = 0;
    }

    public class SeminarResponseDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? TitleBn { get; set; }
        public string DateText { get; set; } = string.Empty;
        public string? DateTextBn { get; set; }
        public string TimeText { get; set; } = string.Empty;
        public string? TimeTextBn { get; set; }
        public DateTime? ScheduledAt { get; set; }
        public string Location { get; set; } = "ONLINE";
        public string? LocationBn { get; set; }
        public bool IsFree { get; set; }
        public string FormUrl { get; set; } = string.Empty;
        public string? StatusText { get; set; }
        public string? StatusTextBn { get; set; }
        public bool IsActive { get; set; }
        public int DisplayOrder { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
