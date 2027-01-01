using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Common;
using VDCBD.API.Interfaces;
using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;

namespace VDCBD.API.Services
{
    public class FileUploadService : IFileUploadService
    {
        private const long MaxImageBytes = 5 * 1024 * 1024; // 5MB
        private const long MaxVideoBytes = 500 * 1024 * 1024; // 500MB
        private const int ChunkSizeBytes = 6 * 1024 * 1024; // 6MB chunking for large video uploads
        private const int MaxBulkConcurrency = 3;

        private readonly Cloudinary _cloudinary;
        private readonly string _masterFolder;

        public FileUploadService(IOptions<CloudinarySettings> config)
        {
            var settings = config.Value;
            var envUrl = Environment.GetEnvironmentVariable("CLOUDINARY_URL");

            if (!string.IsNullOrWhiteSpace(settings.CloudinaryUrl))
            {
                _cloudinary = new Cloudinary(settings.CloudinaryUrl);
            }
            else if (!string.IsNullOrWhiteSpace(envUrl))
            {
                _cloudinary = new Cloudinary(envUrl);
            }
            else
            {
                var acc = new Account(
                    settings.CloudName,
                    settings.ApiKey,
                    settings.ApiSecret
                );
                _cloudinary = new Cloudinary(acc);
            }

            _cloudinary.Api.Secure = true;
            _masterFolder = string.IsNullOrWhiteSpace(settings.Folder) ? "vdcbd" : settings.Folder.Trim('/');
        }

        public string ResolveFolderPath(string? folder)
        {
            if (string.IsNullOrWhiteSpace(folder))
                return _masterFolder;

            var cleanFolder = folder.Trim().Trim('/');

            // Normalize legacy folder references (e.g. victory/projects -> vdcbd/projects)
            if (cleanFolder.StartsWith("victory/", StringComparison.OrdinalIgnoreCase))
                cleanFolder = cleanFolder[8..].Trim('/');

            if (cleanFolder.Equals(_masterFolder, StringComparison.OrdinalIgnoreCase))
                return _masterFolder;

            if (cleanFolder.StartsWith($"{_masterFolder}/", StringComparison.OrdinalIgnoreCase))
                return cleanFolder;

            return $"{_masterFolder}/{cleanFolder}";
        }

        public async Task<FileUploadResponseDto> UploadFileAsync(IFormFile file, string folder = "general", CancellationToken cancellationToken = default)
        {
            if (file == null || file.Length == 0)
                throw new ApiException("No file provided.", 400);

            var fileKind = await DetectFileKindAsync(file);
            if (fileKind == FileKind.Unknown)
                throw new ApiException("Unsupported file type. Allowed types are JPG, PNG, WEBP, MP4, and WEBM.", 400);

            if (fileKind == FileKind.Video)
                return await UploadVideoAsync(file, folder, cancellationToken);

            if (file.Length > MaxImageBytes)
                throw new ApiException("Image file size must not exceed 5MB.", 400);

            var targetFolder = ResolveFolderPath(folder);
            var safeFileName = SanitizeFileName(file.FileName);

            await using var stream = file.OpenReadStream();
            var uploadParams = new ImageUploadParams
            {
                File = new FileDescription(safeFileName, stream),
                Folder = targetFolder,
                Transformation = new Transformation().Quality("auto").FetchFormat("auto")
            };

            var uploadResult = await _cloudinary.UploadAsync(uploadParams, cancellationToken);

            if (uploadResult.Error != null)
                throw new ApiException(uploadResult.Error.Message, 500);

            return new FileUploadResponseDto
            {
                Url = uploadResult.SecureUrl?.ToString() ?? uploadResult.Url?.ToString() ?? string.Empty,
                PublicId = uploadResult.PublicId,
                Format = uploadResult.Format,
                OriginalFileName = file.FileName,
                ResourceType = "image",
                Bytes = uploadResult.Bytes,
                Width = uploadResult.Width,
                Height = uploadResult.Height
            };
        }

        public async Task<FileUploadResponseDto> UploadVideoAsync(IFormFile file, string folder = "videos", CancellationToken cancellationToken = default)
        {
            if (file == null || file.Length == 0)
                throw new ApiException("No video file provided.", 400);

            var fileKind = await DetectFileKindAsync(file);
            if (fileKind != FileKind.Video)
                throw new ApiException("The uploaded file is not a valid video (MP4 or WEBM).", 400);

            if (file.Length > MaxVideoBytes)
                throw new ApiException("Video file size must not exceed 500MB.", 400);

            var targetFolder = ResolveFolderPath(string.IsNullOrWhiteSpace(folder) || folder == "general" ? "videos" : folder);
            var safeFileName = SanitizeFileName(file.FileName);

            await using var stream = file.OpenReadStream();
            var uploadParams = new VideoUploadParams
            {
                File = new FileDescription(safeFileName, stream),
                Folder = targetFolder,
                Transformation = new Transformation().Quality("auto")
            };

            // Use chunked upload for high reliability with large video files
            var uploadResult = await _cloudinary.UploadLargeAsync(uploadParams, bufferSize: ChunkSizeBytes, cancellationToken: cancellationToken);

            if (uploadResult.Error != null)
                throw new ApiException(uploadResult.Error.Message, 500);

            var secureUrl = uploadResult.SecureUrl?.ToString() ?? uploadResult.Url?.ToString() ?? string.Empty;
            var thumbnailUrl = !string.IsNullOrEmpty(uploadResult.PublicId)
                ? _cloudinary.Api.UrlVideoUp.Format("jpg").BuildUrl(uploadResult.PublicId)
                : null;

            return new FileUploadResponseDto
            {
                Url = secureUrl,
                PublicId = uploadResult.PublicId,
                Format = uploadResult.Format,
                OriginalFileName = file.FileName,
                ResourceType = "video",
                Bytes = uploadResult.Bytes,
                Duration = uploadResult.Duration,
                ThumbnailUrl = thumbnailUrl,
                Width = uploadResult.Width,
                Height = uploadResult.Height
            };
        }

        public async Task<FileUploadResponseDto> UploadStreamAsync(Stream stream, string fileName, string folder = "general", CancellationToken cancellationToken = default)
        {
            if (stream == null || stream.Length == 0)
                throw new ApiException("Empty stream provided.", 400);

            var header = new byte[12];
            stream.Position = 0;
            var bytesRead = await stream.ReadAsync(header.AsMemory(0, 12), cancellationToken);
            stream.Position = 0;

            var fileKind = DetectBytesKind(header, bytesRead);
            if (fileKind == FileKind.Unknown)
                throw new ApiException($"Unsupported file type for {fileName}.", 400);

            var safeFileName = SanitizeFileName(fileName);

            if (fileKind == FileKind.Video)
            {
                if (stream.Length > MaxVideoBytes)
                    throw new ApiException($"Video {fileName} exceeds 500MB limit.", 400);

                var targetFolder = ResolveFolderPath(string.IsNullOrWhiteSpace(folder) || folder == "general" ? "videos" : folder);
                var uploadParams = new VideoUploadParams
                {
                    File = new FileDescription(safeFileName, stream),
                    Folder = targetFolder,
                    Transformation = new Transformation().Quality("auto")
                };

                var uploadResult = await _cloudinary.UploadLargeAsync(uploadParams, bufferSize: ChunkSizeBytes, cancellationToken: cancellationToken);
                if (uploadResult.Error != null)
                    throw new ApiException(uploadResult.Error.Message, 500);

                return new FileUploadResponseDto
                {
                    Url = uploadResult.SecureUrl?.ToString() ?? uploadResult.Url?.ToString() ?? string.Empty,
                    PublicId = uploadResult.PublicId,
                    Format = uploadResult.Format,
                    OriginalFileName = fileName,
                    ResourceType = "video",
                    Bytes = uploadResult.Bytes,
                    Duration = uploadResult.Duration,
                    ThumbnailUrl = _cloudinary.Api.UrlVideoUp.Format("jpg").BuildUrl(uploadResult.PublicId),
                    Width = uploadResult.Width,
                    Height = uploadResult.Height
                };
            }
            else
            {
                if (stream.Length > MaxImageBytes)
                    throw new ApiException($"Image {fileName} exceeds 5MB limit.", 400);

                var targetFolder = ResolveFolderPath(folder);
                var uploadParams = new ImageUploadParams
                {
                    File = new FileDescription(safeFileName, stream),
                    Folder = targetFolder,
                    Transformation = new Transformation().Quality("auto").FetchFormat("auto")
                };

                var uploadResult = await _cloudinary.UploadAsync(uploadParams, cancellationToken);
                if (uploadResult.Error != null)
                    throw new ApiException(uploadResult.Error.Message, 500);

                return new FileUploadResponseDto
                {
                    Url = uploadResult.SecureUrl?.ToString() ?? uploadResult.Url?.ToString() ?? string.Empty,
                    PublicId = uploadResult.PublicId,
                    Format = uploadResult.Format,
                    OriginalFileName = fileName,
                    ResourceType = "image",
                    Bytes = uploadResult.Bytes,
                    Width = uploadResult.Width,
                    Height = uploadResult.Height
                };
            }
        }

        public async Task<List<FileUploadResponseDto>> UploadBulkAsync(
            IEnumerable<IFormFile> files,
            string folder = "general",
            IProgress<int>? progress = null,
            CancellationToken cancellationToken = default)
        {
            var fileList = files?.ToList() ?? new List<IFormFile>();
            if (fileList.Count == 0)
                throw new ApiException("No files provided for bulk upload.", 400);

            var results = new List<FileUploadResponseDto>();
            var semaphore = new SemaphoreSlim(MaxBulkConcurrency, MaxBulkConcurrency);
            var completedCount = 0;
            var totalCount = fileList.Count;

            var tasks = fileList.Select(async file =>
            {
                await semaphore.WaitAsync(cancellationToken);
                try
                {
                    var result = await UploadFileAsync(file, folder, cancellationToken);
                    lock (results)
                    {
                        results.Add(result);
                        completedCount++;
                        progress?.Report((int)((completedCount / (double)totalCount) * 100));
                    }
                }
                finally
                {
                    semaphore.Release();
                }
            });

            await Task.WhenAll(tasks);
            return results;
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

        public CloudinarySignatureDto GetUploadSignature(string folder = "general")
        {
            var targetFolder = ResolveFolderPath(folder);
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            var parameters = new SortedDictionary<string, object>
            {
                { "folder", targetFolder },
                { "timestamp", timestamp }
            };

            var signature = _cloudinary.Api.SignParameters(parameters);

            return new CloudinarySignatureDto
            {
                Signature = signature,
                Timestamp = timestamp,
                ApiKey = _cloudinary.Api.Account.ApiKey,
                CloudName = _cloudinary.Api.Account.Cloud,
                Folder = targetFolder
            };
        }

        public async Task<List<FileUploadResponseDto>> SearchAssetsAsync(
            string query,
            string resourceType = "video",
            string folder = "videos",
            CancellationToken cancellationToken = default)
        {
            var targetFolder = ResolveFolderPath(folder);
            var expression = $"folder:{targetFolder}*";
            if (!string.IsNullOrWhiteSpace(query))
            {
                var sanitized = System.Text.RegularExpressions.Regex.Replace(query.Trim(), @"[^a-zA-Z0-9._\-/ ]", "");
                if (!string.IsNullOrEmpty(sanitized))
                {
                    expression += $" AND (public_id:*{sanitized}* OR filename:*{sanitized}*)";
                }
            }

            var search = _cloudinary.Search()
                .Expression(expression)
                .SortBy("created_at", "desc")
                .MaxResults(50);

            var result = await search.ExecuteAsync();

            if (result.Error != null)
                throw new ApiException(result.Error.Message, 500);

            var list = new List<FileUploadResponseDto>();
            if (result.Resources != null)
            {
                foreach (var resource in result.Resources)
                {
                    var isVid = resource.ResourceType == ResourceType.Video;
                    var thumb = isVid
                        ? _cloudinary.Api.UrlVideoUp.Format("jpg").BuildUrl(resource.PublicId)
                        : resource.SecureUrl;

                    list.Add(new FileUploadResponseDto
                    {
                        Url = resource.SecureUrl,
                        PublicId = resource.PublicId,
                        Format = resource.Format,
                        OriginalFileName = resource.FileName ?? resource.PublicId,
                        ResourceType = isVid ? "video" : "image",
                        Bytes = resource.Bytes,
                        ThumbnailUrl = thumb,
                        Width = resource.Width,
                        Height = resource.Height
                    });
                }
            }

            return list;
        }

        private static async Task<FileKind> DetectFileKindAsync(IFormFile file)
        {
            var header = new byte[12];
            await using var stream = file.OpenReadStream();
            var bytesRead = await stream.ReadAsync(header.AsMemory(0, 12));
            return DetectBytesKind(header, bytesRead);
        }

        private static FileKind DetectBytesKind(byte[] header, int bytesRead)
        {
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
