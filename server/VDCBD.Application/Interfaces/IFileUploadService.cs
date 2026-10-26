using Microsoft.AspNetCore.Http;
using VDCBD.API.DTOs.Common;

namespace VDCBD.API.Interfaces
{
    public interface IFileUploadService
    {
        Task<FileUploadResponseDto> UploadFileAsync(IFormFile file, string folder = "general", CancellationToken cancellationToken = default);
        Task<FileUploadResponseDto> UploadVideoAsync(IFormFile file, string folder = "videos", CancellationToken cancellationToken = default);
        Task<FileUploadResponseDto> UploadStreamAsync(Stream stream, string fileName, string folder = "general", CancellationToken cancellationToken = default);
        Task<List<FileUploadResponseDto>> UploadBulkAsync(IEnumerable<IFormFile> files, string folder = "general", IProgress<int>? progress = null, CancellationToken cancellationToken = default);
        Task<List<FileUploadResponseDto>> SearchAssetsAsync(string query, string resourceType = "video", string folder = "videos", CancellationToken cancellationToken = default);
        Task<bool> DeleteFileAsync(string publicId, bool isVideo = false);
        CloudinarySignatureDto GetUploadSignature(string folder = "general");
        string ResolveFolderPath(string? folder);
    }
}
