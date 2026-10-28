using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.DTOs.Service
{
    public class CreateServiceDto
    {
        [Required]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Subtitle { get; set; } = string.Empty;

        [Required]
        public string Description { get; set; } = string.Empty;

        /// <summary>Pipe-separated feature strings (e.g. "LOD 100–500 models|COBie data integration")</summary>
        public string? Features { get; set; }

        /// <summary>Pipe-separated workflow step names in order</summary>
        public string? WorkflowSteps { get; set; }

        public string? IconName { get; set; }
        public string? Category { get; set; }
        public string? LearnMoreUrl { get; set; }
        public string? ImageUrl { get; set; }
        public string? ImagePublicId { get; set; }
        public bool IsPublished { get; set; } = true;
        public int DisplayOrder { get; set; } = 0;
        public string? CompletedProjects { get; set; }
    }
}
