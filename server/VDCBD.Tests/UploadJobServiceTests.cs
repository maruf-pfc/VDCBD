using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using VDCBD.API.Interfaces;
using VDCBD.API.Services;

namespace VDCBD.Tests
{
    public class UploadJobServiceTests
    {
        private readonly Mock<IFileUploadService> _mockUploadService = new();
        private readonly UploadJobService _jobService;

        public UploadJobServiceTests()
        {
            _jobService = new UploadJobService(_mockUploadService.Object, NullLogger<UploadJobService>.Instance);
        }

        [Fact]
        public void CreateJob_InitializesJobWithCorrectCountAndStatus()
        {
            var job = _jobService.CreateJob(5);

            Assert.NotNull(job);
            Assert.NotEmpty(job.JobId);
            Assert.Equal(5, job.TotalFiles);
            Assert.Equal(0, job.ProcessedFiles);
            Assert.Equal(0, job.ProgressPercentage);
            Assert.Equal("Processing", job.Status);
            Assert.Contains(job.JobId, job.ProgressUrl);
            Assert.Contains(job.JobId, job.StreamUrl);
        }

        [Fact]
        public void GetJob_ReturnsNullForNonExistentJob()
        {
            var result = _jobService.GetJob("non-existent-id");
            Assert.Null(result);
        }

        [Fact]
        public void GetJob_ReturnsExistingJobState()
        {
            var job = _jobService.CreateJob(3);
            var fetched = _jobService.GetJob(job.JobId);

            Assert.NotNull(fetched);
            Assert.Equal(job.JobId, fetched.JobId);
            Assert.Equal(3, fetched.TotalFiles);
        }
    }
}
