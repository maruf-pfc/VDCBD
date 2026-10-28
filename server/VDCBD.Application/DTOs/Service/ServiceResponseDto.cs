namespace VDCBD.API.DTOs.Service
{
    public class ServiceResponseDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Subtitle { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public List<string> Features { get; set; } = [];
        public List<string> WorkflowSteps { get; set; } = [];
        public string? IconName { get; set; }
        public string? Category { get; set; }
        public string? LearnMoreUrl { get; set; }
        public string? ImageUrl { get; set; }
        public bool IsPublished { get; set; }
        public int DisplayOrder { get; set; }
        public string? CompletedProjects { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
