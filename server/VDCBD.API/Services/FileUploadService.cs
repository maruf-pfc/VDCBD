using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Common;
using VDCBD.API.Interfaces;
using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Options;

namespace VDCBD.API.Services
{
    public class FileUploadService : IFileUploadService
    {
        private const long MaxImageBytes = 5 * 1024 * 1024;
        private const long MaxVideoBytes = 500 * 1024 * 1024;
        private readonly Cloudinary _cloudinary;

        public FileUploadService(IOptions<CloudinarySettings> config)
        {
            var acc = new Account(
                config.Value.CloudName,
                config.Value.ApiKey,
                config.Value.ApiSecret
            );

            _cloudinary = new Cloudinary(acc);
        }

        public async Task<FileUploadResponseDto> UploadFileAsync(IFormFile file, string folder = "victory")
        {
            if (file == null || file.Length == 0)
                throw new ApiException("No file provided.", 400);

            var fileKind = await DetectFileKindAsync(file);
            if (fileKind == FileKind.Unknown)
                throw new ApiException("Unsupported file type. Allowed types are JPG, PNG, WEBP, MP4, and WEBM.", 400);

            if (fileKind == FileKind.Image && file.Length > MaxImageBytes)
                throw new ApiException("Image file size must not exceed 5MB.", 400);

            if (fileKind == FileKind.Video && file.Length > MaxVideoBytes)
                throw new ApiException("Video file size must not exceed 500MB.", 400);

            var isVideo = fileKind == FileKind.Video;
            var safeFileName = SanitizeFileName(file.FileName);
            var uploadResult = new RawUploadResult();

            using var stream = file.OpenReadStream();
            
            if (isVideo)
            {
                var uploadParams = new VideoUploadParams
                {
                    File = new FileDescription(safeFileName, stream),
                    Folder = folder,
                    Transformation = new Transformation().Quality("auto")
                };
                uploadResult = await _cloudinary.UploadAsync(uploadParams);
            }
            else
            {
                var uploadParams = new ImageUploadParams
                {
                    File = new FileDescription(safeFileName, stream),
                    Folder = folder,
                    Transformation = new Transformation().Quality("auto").FetchFormat("auto")
                };
                uploadResult = await _cloudinary.UploadAsync(uploadParams);
            }

            if (uploadResult.Error != null)
                throw new ApiException(uploadResult.Error.Message, 500);

            return new FileUploadResponseDto
            {
                Url = uploadResult.SecureUrl.ToString(),
                PublicId = uploadResult.PublicId,
                Format = uploadResult.Format
            };
        }

        public async Task<bool> DeleteFileAsync(string publicId, bool isVideo = false)
        {
            var deleteParams = new DeletionParams(publicId)
            {
                ResourceType = isVideo ? ResourceType.Video : ResourceType.Image
            };

            var result = await _cloudinary.DestroyAsync(deleteParams);

            if (result.Error != null)
                throw new ApiException(result.Error.Message, 500);

            return result.Result == "ok";
        }

        public CloudinarySignatureDto GetUploadSignature(string folder = "victory")
        {
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            var parameters = new SortedDictionary<string, object>
            {
                { "folder", folder },
                { "timestamp", timestamp }
            };

            var signature = _cloudinary.Api.SignParameters(parameters);

            return new CloudinarySignatureDto
            {
                Signature = signature,
                Timestamp = timestamp,
                ApiKey = _cloudinary.Api.Account.ApiKey,
                CloudName = _cloudinary.Api.Account.Cloud,
                Folder = folder
            };
        }

        private static async Task<FileKind> DetectFileKindAsync(IFormFile file)
        {
            var header = new byte[12];
            await using var stream = file.OpenReadStream();
            var bytesRead = await stream.ReadAsync(header);

            if (bytesRead >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
                return FileKind.Image;

            if (bytesRead >= 8 && header[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
                return FileKind.Image;

            if (bytesRead >= 12 && header[0] == 0x52 && header[1] == 0x49 && header[2] == 0x46 && header[3] == 0x46 &&
                header[8] == 0x57 && header[9] == 0x45 && header[10] == 0x42 && header[11] == 0x50)
                return FileKind.Image;

            if (bytesRead >= 12 && header[4] == 0x66 && header[5] == 0x74 && header[6] == 0x79 && header[7] == 0x70)
                return FileKind.Video;

            if (bytesRead >= 4 && header[0] == 0x1A && header[1] == 0x45 && header[2] == 0xDF && header[3] == 0xA3)
                return FileKind.Video;

            return FileKind.Unknown;
        }

        private static string SanitizeFileName(string fileName)
        {
            var name = Path.GetFileName(fileName);
            var invalidChars = Path.GetInvalidFileNameChars();
            return string.Concat(name.Select(ch => invalidChars.Contains(ch) ? '-' : ch));
        }

        private enum FileKind
        {
            Unknown,
            Image,
            Video
        }
    }
}
