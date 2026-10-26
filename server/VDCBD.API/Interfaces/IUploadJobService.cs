using VDCBD.API.DTOs.Common;

namespace VDCBD.API.Interfaces
{
    public interface IUploadJobService
    {
        BulkUploadResponseDto CreateJob(int totalFiles);
        BulkUploadResponseDto? GetJob(string jobId);
        Task ProcessBackgroundBulkUploadAsync(string jobId, List<(string TempPath, string FileName, string ContentType)> fileItems, string folder, CancellationToken cancellationToken = default);
        IAsyncEnumerable<BulkUploadResponseDto> StreamJobProgressAsync(string jobId, CancellationToken cancellationToken);
    }
}
