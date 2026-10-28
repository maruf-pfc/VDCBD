namespace VDCBD.API.DTOs.Service
{
    public class UpdateServiceDto
    {
        public string? Title { get; set; }
        public string? Subtitle { get; set; }
        public string? Description { get; set; }
        public string? Features { get; set; }
        public string? WorkflowSteps { get; set; }
        public string? IconName { get; set; }
        public string? Category { get; set; }
        public string? LearnMoreUrl { get; set; }
        public string? ImageUrl { get; set; }
        public string? ImagePublicId { get; set; }
        public bool? IsPublished { get; set; }
        public int? DisplayOrder { get; set; }
        public string? CompletedProjects { get; set; }
    }
}
