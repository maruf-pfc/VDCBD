using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System.Security.Claims;
using VDCBD.API.Controllers;
using VDCBD.API.DTOs.Blog;
using VDCBD.API.Interfaces;

namespace VDCBD.Tests;

public class PublicContentAuthorizationTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task BlogListing_OnlyAdminCanRequestDrafts(bool admin)
    {
        var service = new Mock<IBlogService>();
        service.Setup(x => x.GetAllPostsAsync(!admin))
            .ReturnsAsync(Array.Empty<BlogPostResponseDto>());
        var controller = new BlogController(service.Object)
        {
            ControllerContext = CreateContext(admin)
        };
        await controller.GetAll(publishedOnly: false);
        service.Verify(x => x.GetAllPostsAsync(!admin), Times.Once);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task BlogDetails_OnlyAdminCanReadDraft(bool admin)
    {
        var id = Guid.NewGuid();
        var service = new Mock<IBlogService>();
        service.Setup(x => x.GetPostByIdAsync(id))
            .ReturnsAsync(new BlogPostResponseDto { Id = id, IsPublished = false });
        var controller = new BlogController(service.Object)
        {
            ControllerContext = CreateContext(admin)
        };
        var response = await controller.GetById(id);
        if (admin) Assert.IsType<OkObjectResult>(response.Result);
        else Assert.IsType<NotFoundResult>(response.Result);
    }

    [Theory]
    [InlineData("GetSummary")]
    [InlineData("GetFiltered")]
    public void SeminarAdminEndpoints_RequireAdminRole(string action)
    {
        var method = typeof(SeminarController).GetMethod(action)!;
        var attribute = Assert.Single(method.GetCustomAttributes(typeof(AuthorizeAttribute), true));
        Assert.Equal("Admin", ((AuthorizeAttribute)attribute).Roles);
    }

    private static ControllerContext CreateContext(bool admin)
    {
        var claims = admin ? new[] { new Claim(ClaimTypes.Role, "Admin") } : Array.Empty<Claim>();
        return new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(new ClaimsIdentity(claims, admin ? "test" : null))
            }
        };
    }
}
