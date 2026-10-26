namespace VDCBD.API.DTOs.Common
{
    public class FileUploadResponseDto
    {
        public string Url { get; set; } = string.Empty;
        public string PublicId { get; set; } = string.Empty;
        public string Format { get; set; } = string.Empty;
        public string OriginalFileName { get; set; } = string.Empty;
        public string ResourceType { get; set; } = "image";
        public long Bytes { get; set; }
        public double? Duration { get; set; }
        public string? ThumbnailUrl { get; set; }
        public int? Width { get; set; }
        public int? Height { get; set; }
    }
}
