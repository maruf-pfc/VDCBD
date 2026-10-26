namespace VDCBD.API.DTOs.Common
{
    public class BulkUploadResponseDto
    {
        public string JobId { get; set; } = string.Empty;
        public string Status { get; set; } = "Processing"; // Queued, Processing, Completed, Failed
        public int TotalFiles { get; set; }
        public int ProcessedFiles { get; set; }
        public int FailedFiles { get; set; }
        public int ProgressPercentage { get; set; }
        public List<FileUploadResponseDto> Results { get; set; } = new();
        public List<string> Errors { get; set; } = new();
        public string ProgressUrl { get; set; } = string.Empty;
        public string StreamUrl { get; set; } = string.Empty;
    }
}
