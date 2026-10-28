using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.Models
{
    /// <summary>
    /// Represents a company service offering (e.g. Revit Modeling, Structural Design, Interior Design).
    /// Admins create and manage entries from the admin panel.
    /// </summary>
    public class Service
    {
        public Guid Id { get; set; }

        [Required]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Subtitle { get; set; } = string.Empty;

        [Required]
        public string Description { get; set; } = string.Empty;

        /// <summary>Pipe-separated feature highlights (e.g. "LOD 100–500 models|COBie data integration")</summary>
        public string? Features { get; set; }

        /// <summary>Pipe-separated ordered workflow step titles</summary>
        public string? WorkflowSteps { get; set; }

        public string? IconName { get; set; }      // e.g. "cube", "architecture", "settings"

        public string? Category { get; set; }      // e.g. "Architectural", "Structural", "MEP"

        public string? LearnMoreUrl { get; set; }

        public string? ImageUrl { get; set; }
        public string? ImagePublicId { get; set; }

        public bool IsPublished { get; set; } = true;

        public int DisplayOrder { get; set; } = 0;

        /// <summary>Number or string of completed projects (e.g. "45+" or "25") displayed in capability badge</summary>
        public string? CompletedProjects { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
    }
}
