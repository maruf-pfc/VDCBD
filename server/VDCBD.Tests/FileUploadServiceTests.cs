using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.Services;

namespace VDCBD.Tests;

public class FileUploadServiceTests
{
    private readonly FileUploadService _service = new(Options.Create(new CloudinarySettings
    {
        CloudName = "cloud",
        ApiKey = "key",
        ApiSecret = "secret"
    }));

    [Fact]
    public async Task UploadFileAsync_RejectsSpoofedImageContent()
    {
        var file = CreateFormFile("avatar.png", "image/png", "not really an image"u8.ToArray());

        var exception = await Assert.ThrowsAsync<ApiException>(() => _service.UploadFileAsync(file));

        Assert.Equal(400, exception.StatusCode);
        Assert.Contains("Unsupported file type", exception.Message);
    }

    [Fact]
    public async Task UploadFileAsync_RejectsImagesOverFiveMegabytes()
    {
        var bytes = new byte[(5 * 1024 * 1024) + 1];
        bytes[0] = 0xFF;
        bytes[1] = 0xD8;
        bytes[2] = 0xFF;
        var file = CreateFormFile("large.jpg", "image/jpeg", bytes);

        var exception = await Assert.ThrowsAsync<ApiException>(() => _service.UploadFileAsync(file));

        Assert.Equal(400, exception.StatusCode);
        Assert.Contains("5MB", exception.Message);
    }

    [Fact]
    public void GetUploadSignature_ReturnsValidSignatureAndTimestamp()
    {
        var result = _service.GetUploadSignature("courses");

        Assert.NotNull(result);
        Assert.NotEmpty(result.Signature);
        Assert.True(result.Timestamp > 0);
        Assert.Equal("cloud", result.CloudName);
        Assert.Equal("key", result.ApiKey);
        Assert.Equal("vdcbd/courses", result.Folder);
    }

    [Theory]
    [InlineData("courses", "vdcbd/courses")]
    [InlineData("victory/projects", "vdcbd/projects")]
    [InlineData("vdcbd/videos", "vdcbd/videos")]
    [InlineData("vdcbd", "vdcbd")]
    [InlineData(null, "vdcbd")]
    [InlineData("", "vdcbd")]
    public void ResolveFolderPath_NormalizesToDedicatedMasterFolder(string? input, string expected)
    {
        var resolved = _service.ResolveFolderPath(input);
        Assert.Equal(expected, resolved);
    }

    [Fact]
    public async Task UploadVideoAsync_RejectsNonVideoFiles()
    {
        var fakeVideo = CreateFormFile("not-video.mp4", "video/mp4", "fake content"u8.ToArray());

        var exception = await Assert.ThrowsAsync<ApiException>(() => _service.UploadVideoAsync(fakeVideo));

        Assert.Equal(400, exception.StatusCode);
        Assert.Contains("not a valid video", exception.Message);
    }

    private static IFormFile CreateFormFile(string fileName, string contentType, byte[] bytes)
    {
        return new FormFile(new MemoryStream(bytes), 0, bytes.Length, "file", fileName)
        {
            Headers = new HeaderDictionary(),
            ContentType = contentType
        };
    }
}
