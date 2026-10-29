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
        public DateTime? EndAt { get; set; }

        public string Location { get; set; } = "Online (Zoom)";
        public string? LocationBn { get; set; }

        public bool IsFree { get; set; } = true;

        [Required(ErrorMessage = "Registration URL or Google Form link is required")]
        public string FormUrl { get; set; } = string.Empty;

        public string? JoinUrl { get; set; }

        public string? Description { get; set; }
        public string? FullDescription { get; set; }
        public string? ImageUrl { get; set; }
        public string? ImagePublicId { get; set; }

        public string SeminarType { get; set; } = "Online"; // Online, Hybrid, In-Person
        public string Status { get; set; } = "Upcoming"; // Upcoming, Completed, Cancelled

        public int? Capacity { get; set; } = 100;
        public int RegisteredCount { get; set; } = 0;
        public string? SpeakersJson { get; set; }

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
        public DateTime? EndAt { get; set; }

        public string Location { get; set; } = "Online (Zoom)";
        public string? LocationBn { get; set; }

        public bool IsFree { get; set; } = true;

        [Required(ErrorMessage = "Registration URL or Google Form link is required")]
        public string FormUrl { get; set; } = string.Empty;

        public string? JoinUrl { get; set; }

        public string? Description { get; set; }
        public string? FullDescription { get; set; }
        public string? ImageUrl { get; set; }
        public string? ImagePublicId { get; set; }

        public string SeminarType { get; set; } = "Online";
        public string Status { get; set; } = "Upcoming";

        public int? Capacity { get; set; } = 100;
        public int RegisteredCount { get; set; } = 0;
        public string? SpeakersJson { get; set; }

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
        public DateTime? EndAt { get; set; }
        public string Location { get; set; } = "Online (Zoom)";
        public string? LocationBn { get; set; }
        public bool IsFree { get; set; }
        public string FormUrl { get; set; } = string.Empty;
        public string? JoinUrl { get; set; }
        public string? Description { get; set; }
        public string? FullDescription { get; set; }
        public string? ImageUrl { get; set; }
        public string? ImagePublicId { get; set; }
        public string SeminarType { get; set; } = "Online";
        public string Status { get; set; } = "Upcoming";
        public int? Capacity { get; set; }
        public int RegisteredCount { get; set; }
        public string? SpeakersJson { get; set; }
        public string? StatusText { get; set; }
        public string? StatusTextBn { get; set; }
        public bool IsActive { get; set; }
        public int DisplayOrder { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }

    public class SeminarSummaryDto
    {
        public int TotalSeminars { get; set; }
        public int UpcomingCount { get; set; }
        public int CompletedCount { get; set; }
        public int CancelledCount { get; set; }
        public List<int> TotalSparkline { get; set; } = new();
        public List<int> UpcomingSparkline { get; set; } = new();
        public List<int> CompletedSparkline { get; set; } = new();
        public List<int> CancelledSparkline { get; set; } = new();
    }

    public class SeminarFilterParams
    {
        public string? Search { get; set; }
        public string? Status { get; set; }
        public string? Location { get; set; }
        public string? Type { get; set; }
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 8;
    }
}
