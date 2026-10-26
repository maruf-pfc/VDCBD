using System.Text.Json;
using VDCBD.API.Common;
using VDCBD.API.DTOs.Common;
using VDCBD.API.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class UploadController : ControllerBase
    {
        private readonly IFileUploadService _fileUploadService;
        private readonly IUploadJobService _uploadJobService;

        public UploadController(IFileUploadService fileUploadService, IUploadJobService uploadJobService)
        {
            _fileUploadService = fileUploadService;
            _uploadJobService = uploadJobService;
        }

        [HttpPost]
        public async Task<ActionResult<ApiResponse<FileUploadResponseDto>>> UploadFile(
            IFormFile file,
            [FromQuery] string folder = "general",
            CancellationToken cancellationToken = default)
        {
            var result = await _fileUploadService.UploadFileAsync(file, folder, cancellationToken);
            return Ok(ApiResponse<FileUploadResponseDto>.SuccessResponse(result, "File uploaded successfully."));
        }

        [HttpPost("video")]
        public async Task<ActionResult<ApiResponse<FileUploadResponseDto>>> UploadVideo(
            IFormFile file,
            [FromQuery] string folder = "videos",
            CancellationToken cancellationToken = default)
        {
            var result = await _fileUploadService.UploadVideoAsync(file, folder, cancellationToken);
            return Ok(ApiResponse<FileUploadResponseDto>.SuccessResponse(result, "Video uploaded and optimized successfully."));
        }

        [HttpPost("bulk")]
        public async Task<ActionResult<ApiResponse<object>>> UploadBulk(
            [FromForm] List<IFormFile> files,
            [FromQuery] string folder = "general",
            [FromQuery] bool @async = true,
            CancellationToken cancellationToken = default)
        {
            if (files == null || files.Count == 0)
            {
                return BadRequest(ApiResponse<object>.FailureResponse("No files provided for upload."));
            }

            if (!@async)
            {
                var directResults = await _fileUploadService.UploadBulkAsync(files, folder, cancellationToken: cancellationToken);
                return Ok(ApiResponse<List<FileUploadResponseDto>>.SuccessResponse(directResults, $"{directResults.Count} files uploaded successfully."));
            }

            // Create temporary disk buffers to allow asynchronous processing after HTTP response
            var tempDir = Path.Combine(Path.GetTempPath(), "vdcbd_uploads", Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(tempDir);

            var tempFiles = new List<(string TempPath, string FileName, string ContentType)>();

            foreach (var file in files)
            {
                var safeName = Path.GetFileName(file.FileName);
                var tempPath = Path.Combine(tempDir, $"{Guid.NewGuid():N}_{safeName}");
                await using (var stream = new FileStream(tempPath, FileMode.Create, FileAccess.Write, FileShare.None, 4096, true))
                {
                    await file.CopyToAsync(stream, cancellationToken);
                }
                tempFiles.Add((tempPath, safeName, file.ContentType));
            }

            var job = _uploadJobService.CreateJob(tempFiles.Count);

            // Execute heavy background processing
            _ = Task.Run(async () =>
            {
                try
                {
                    await _uploadJobService.ProcessBackgroundBulkUploadAsync(job.JobId, tempFiles, folder);
                }
                finally
                {
                    try
                    {
                        if (Directory.Exists(tempDir))
                            Directory.Delete(tempDir, true);
                    }
                    catch
                    {
                        // Ignore directory deletion cleanup errors
                    }
                }
            });

            return Accepted(job.ProgressUrl, ApiResponse<BulkUploadResponseDto>.SuccessResponse(job, "Bulk upload job accepted and queued for background processing."));
        }

        [HttpGet("jobs/{jobId}")]
        public ActionResult<ApiResponse<BulkUploadResponseDto>> GetJobStatus(string jobId)
        {
            var job = _uploadJobService.GetJob(jobId);
            if (job == null)
            {
                return NotFound(ApiResponse<BulkUploadResponseDto>.FailureResponse("Upload job not found."));
            }

            return Ok(ApiResponse<BulkUploadResponseDto>.SuccessResponse(job, "Job progress retrieved successfully."));
        }

        [HttpGet("jobs/{jobId}/stream")]
        public async Task StreamJobProgress(string jobId, CancellationToken cancellationToken)
        {
            var job = _uploadJobService.GetJob(jobId);
            if (job == null)
            {
                Response.StatusCode = 404;
                await Response.WriteAsync("Job not found", cancellationToken);
                return;
            }

            Response.Headers.Append("Content-Type", "text/event-stream");
            Response.Headers.Append("Cache-Control", "no-cache");
            Response.Headers.Append("Connection", "keep-alive");

            var jsonOptions = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

            await foreach (var progress in _uploadJobService.StreamJobProgressAsync(jobId, cancellationToken))
            {
                var json = JsonSerializer.Serialize(progress, jsonOptions);
                await Response.WriteAsync($"data: {json}\n\n", cancellationToken);
                await Response.Body.FlushAsync(cancellationToken);
            }
        }

        [HttpDelete]
        public async Task<ActionResult<ApiResponse<bool>>> DeleteFile([FromQuery] string publicId, [FromQuery] bool isVideo = false)
        {
            var result = await _fileUploadService.DeleteFileAsync(publicId, isVideo);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "File deleted successfully."));
        }

        [HttpGet("signature")]
        public ActionResult<ApiResponse<CloudinarySignatureDto>> GetSignature([FromQuery] string folder = "general")
        {
            var signature = _fileUploadService.GetUploadSignature(folder);
            return Ok(ApiResponse<CloudinarySignatureDto>.SuccessResponse(signature, "Upload signature generated successfully."));
        }

        [HttpGet("search")]
        public async Task<ActionResult<ApiResponse<List<FileUploadResponseDto>>>> SearchAssets(
            [FromQuery] string? query = null,
            [FromQuery] string resourceType = "video",
            [FromQuery] string folder = "videos",
            CancellationToken cancellationToken = default)
        {
            var results = await _fileUploadService.SearchAssetsAsync(query ?? string.Empty, resourceType, folder, cancellationToken);
            return Ok(ApiResponse<List<FileUploadResponseDto>>.SuccessResponse(results, $"{results.Count} assets found."));
        }
    }
}
