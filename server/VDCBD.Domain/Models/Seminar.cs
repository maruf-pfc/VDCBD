using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.Models
{
    public class Seminar
    {
        public Guid Id { get; set; }

        [Required]
        public string Title { get; set; } = string.Empty;
        public string? TitleBn { get; set; }

        [Required]
        public string DateText { get; set; } = string.Empty; // e.g. "10 July 2026"
        public string? DateTextBn { get; set; } // e.g. "১০ জুলাই ২০২৬"

        [Required]
        public string TimeText { get; set; } = string.Empty; // e.g. "9:00 PM"
        public string? TimeTextBn { get; set; } // e.g. "৯:০০ PM"

        public DateTime? ScheduledAt { get; set; }

        public string Location { get; set; } = "ONLINE";
        public string? LocationBn { get; set; }

        public bool IsFree { get; set; } = true; // true = Free (ফ্রি), false = Paid (পেইড)

        [Required]
        public string FormUrl { get; set; } = string.Empty; // Google Form / registration link

        public string? StatusText { get; set; } = "Seminar time is coming soon 🚀";
        public string? StatusTextBn { get; set; } = "শুরু হতে বাকি";

        public string? Description { get; set; }
        public string? FullDescription { get; set; }
        public string? ImageUrl { get; set; }
        public string? ImagePublicId { get; set; }

        public string SeminarType { get; set; } = "Online"; // Online, Hybrid, In-Person
        public string Status { get; set; } = "Upcoming"; // Upcoming, Completed, Cancelled

        public int? Capacity { get; set; } = 100;
        public int RegisteredCount { get; set; } = 0;
        public string? JoinUrl { get; set; }
        public string? SpeakersJson { get; set; }
        public DateTime? EndAt { get; set; }

        public bool IsActive { get; set; } = true;
        public int DisplayOrder { get; set; } = 0;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
    }
}
