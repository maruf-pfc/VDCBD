using System.Collections.Concurrent;
using System.Runtime.CompilerServices;
using VDCBD.API.DTOs.Common;
using VDCBD.API.Interfaces;
using Microsoft.Extensions.Logging;

namespace VDCBD.API.Services
{
    public class UploadJobService : IUploadJobService
    {
        private readonly IFileUploadService _fileUploadService;
        private readonly ILogger<UploadJobService> _logger;
        private readonly ConcurrentDictionary<string, JobState> _jobs = new();

        public UploadJobService(IFileUploadService fileUploadService, ILogger<UploadJobService> logger)
        {
            _fileUploadService = fileUploadService;
            _logger = logger;
        }

        private static readonly TimeSpan CompletedJobTtl = TimeSpan.FromMinutes(30);

        public BulkUploadResponseDto CreateJob(int totalFiles)
        {
            // Evict finished jobs older than TTL to prevent unbounded singleton memory growth.
            var cutoff = DateTime.UtcNow - CompletedJobTtl;
            foreach (var kv in _jobs)
            {
                if (kv.Value.CompletedAt.HasValue && kv.Value.CompletedAt.Value < cutoff)
                    _jobs.TryRemove(kv.Key, out _);
            }

            var jobId = Guid.NewGuid().ToString("N");
            var state = new JobState
            {
                JobId = jobId,
                TotalFiles = totalFiles,
                ProcessedFiles = 0,
                FailedFiles = 0,
                Status = "Processing",
                CreatedAt = DateTime.UtcNow
            };

            _jobs[jobId] = state;

            return MapToDto(state);
        }

        public BulkUploadResponseDto? GetJob(string jobId)
        {
            if (_jobs.TryGetValue(jobId, out var state))
            {
                return MapToDto(state);
            }

            return null;
        }

        public async Task ProcessBackgroundBulkUploadAsync(
            string jobId,
            List<(string TempPath, string FileName, string ContentType)> fileItems,
            string folder,
            CancellationToken cancellationToken = default)
        {
            if (!_jobs.TryGetValue(jobId, out var state))
                return;

            var semaphore = new SemaphoreSlim(3, 3);
            var tasks = fileItems.Select(async item =>
            {
                await semaphore.WaitAsync(cancellationToken);
                try
                {
                    if (!File.Exists(item.TempPath))
                    {
                        lock (state)
                        {
                            state.FailedFiles++;
                            state.Errors.Add($"File {item.FileName} was not found on temporary disk.");
                        }
                        return;
                    }

                    await using (var fileStream = File.OpenRead(item.TempPath))
                    {
                        var uploadResult = await _fileUploadService.UploadStreamAsync(fileStream, item.FileName, folder, cancellationToken);
                        lock (state)
                        {
                            state.ProcessedFiles++;
                            state.Results.Add(uploadResult);
                        }
                    }

                    try
                    {
                        File.Delete(item.TempPath);
                    }
                    catch
                    {
                        // Ignore cleanup exceptions
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed background upload for {FileName} in job {JobId}", item.FileName, jobId);
                    lock (state)
                    {
                        state.FailedFiles++;
                        state.Errors.Add($"{item.FileName}: {ex.Message}");
                    }
                }
                finally
                {
                    semaphore.Release();
                }
            });

            try
            {
                await Task.WhenAll(tasks);
                state.Status = state.FailedFiles == 0 ? "Completed" : (state.ProcessedFiles > 0 ? "CompletedWithErrors" : "Failed");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Job {JobId} terminated unexpectedly", jobId);
                state.Status = "Failed";
                state.Errors.Add($"Fatal job error: {ex.Message}");
            }
            finally
            {
                state.CompletedAt = DateTime.UtcNow;
            }
        }

        public async IAsyncEnumerable<BulkUploadResponseDto> StreamJobProgressAsync(
            string jobId,
            [EnumeratorCancellation] CancellationToken cancellationToken)
        {
            var lastProcessed = -1;
            var lastStatus = string.Empty;

            while (!cancellationToken.IsCancellationRequested)
            {
                if (!_jobs.TryGetValue(jobId, out var state))
                {
                    yield break;
                }

                if (state.ProcessedFiles != lastProcessed || state.Status != lastStatus)
                {
                    lastProcessed = state.ProcessedFiles;
                    lastStatus = state.Status;
                    yield return MapToDto(state);
                }

                if (state.Status is "Completed" or "CompletedWithErrors" or "Failed")
                {
                    yield break;
                }

                await Task.Delay(400, cancellationToken);
            }
        }

        private static BulkUploadResponseDto MapToDto(JobState state)
        {
            var percent = state.TotalFiles > 0
                ? (int)(((state.ProcessedFiles + state.FailedFiles) / (double)state.TotalFiles) * 100)
                : 0;

            if (percent > 100) percent = 100;

            lock (state)
            {
                return new BulkUploadResponseDto
                {
                    JobId = state.JobId,
                    Status = state.Status,
                    TotalFiles = state.TotalFiles,
                    ProcessedFiles = state.ProcessedFiles,
                    FailedFiles = state.FailedFiles,
                    ProgressPercentage = percent,
                    Results = state.Results.ToList(),
                    Errors = state.Errors.ToList(),
                    ProgressUrl = $"/api/upload/jobs/{state.JobId}",
                    StreamUrl = $"/api/upload/jobs/{state.JobId}/stream"
                };
            }
        }

        private class JobState
        {
            public string JobId { get; set; } = string.Empty;
            public int TotalFiles { get; set; }
            public int ProcessedFiles { get; set; }
            public int FailedFiles { get; set; }
            public string Status { get; set; } = "Processing";
            public List<FileUploadResponseDto> Results { get; set; } = new();
            public List<string> Errors { get; set; } = new();
            public DateTime CreatedAt { get; set; }
            public DateTime? CompletedAt { get; set; }
        }
    }
}
