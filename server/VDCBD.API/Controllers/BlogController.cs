using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VDCBD.API.Common;
using VDCBD.API.DTOs.Blog;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class BlogController : ControllerBase
    {
        private readonly IBlogService _blogService;

        public BlogController(IBlogService blogService)
        {
            _blogService = blogService;
        }

        /// <summary>GET /api/blog?publishedOnly=true&page=1&pageSize=20</summary>
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] bool publishedOnly = false,
            [FromQuery] int? page = null,
            [FromQuery] int? pageSize = null)
        {
            if (User?.IsInRole("Admin") != true) publishedOnly = true;
            if (page.HasValue)
            {
                var pagination = new PaginationParams { PageNumber = page.Value, PageSize = pageSize ?? 20 };
                var paged = await _blogService.GetPagedPostsAsync(pagination, publishedOnly);
                return Ok(ApiResponse<PagedResult<BlogPostResponseDto>>.SuccessResponse(paged));
            }

            var result = await _blogService.GetAllPostsAsync(publishedOnly);
            return Ok(ApiResponse<IEnumerable<BlogPostResponseDto>>.SuccessResponse(result));
        }

        /// <summary>GET /api/blog/{id}</summary>
        [HttpGet("{id:guid}")]
        public async Task<ActionResult<ApiResponse<BlogPostResponseDto>>> GetById(Guid id)
        {
            var result = await _blogService.GetPostByIdAsync(id);
            if (!result.IsPublished && User?.IsInRole("Admin") != true)
                return NotFound();
            return Ok(ApiResponse<BlogPostResponseDto>.SuccessResponse(result));
        }

        /// <summary>GET /api/blog/slug/{slug}</summary>
        [HttpGet("slug/{slug}")]
        public async Task<ActionResult<ApiResponse<BlogPostResponseDto>>> GetBySlug(string slug)
        {
            var result = await _blogService.GetPostBySlugAsync(slug);
            if (!result.IsPublished && User?.IsInRole("Admin") != true)
                return NotFound();
            return Ok(ApiResponse<BlogPostResponseDto>.SuccessResponse(result));
        }

        /// <summary>POST /api/blog  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<ApiResponse<BlogPostResponseDto>>> Create(
            [FromBody] BlogPostCreateDto request)
        {
            var authorId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var result = await _blogService.CreatePostAsync(request, authorId);
            return CreatedAtAction(nameof(GetById), new { id = result.Id },
                ApiResponse<BlogPostResponseDto>.SuccessResponse(result, "Blog post created successfully."));
        }

        /// <summary>PUT /api/blog/{id}  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:guid}")]
        public async Task<ActionResult<ApiResponse<BlogPostResponseDto>>> Update(
            Guid id, [FromBody] BlogPostUpdateDto request)
        {
            var result = await _blogService.UpdatePostAsync(id, request);
            return Ok(ApiResponse<BlogPostResponseDto>.SuccessResponse(result, "Blog post updated successfully."));
        }

        /// <summary>DELETE /api/blog/{id}  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:guid}")]
        public async Task<ActionResult<ApiResponse<bool>>> Delete(Guid id)
        {
            var result = await _blogService.DeletePostAsync(id);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Blog post deleted successfully."));
        }

        /// <summary>POST /api/blog/{postId}/comments  [Authorized]</summary>
        [Authorize]
        [HttpPost("{postId:guid}/comments")]
        public async Task<ActionResult<ApiResponse<BlogCommentResponseDto>>> AddComment(
            Guid postId, [FromBody] BlogCommentCreateDto request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var result = await _blogService.AddCommentAsync(postId, request, userId);
            return Ok(ApiResponse<BlogCommentResponseDto>.SuccessResponse(result, "Comment added successfully."));
        }

        /// <summary>DELETE /api/blog/comments/{commentId}  [Authorized]</summary>
        [Authorize]
        [HttpDelete("comments/{commentId:guid}")]
        public async Task<ActionResult<ApiResponse<bool>>> DeleteComment(Guid commentId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var isAdmin = User.IsInRole("Admin");
            var result = await _blogService.DeleteCommentAsync(commentId, userId, isAdmin);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Comment deleted successfully."));
        }
    }
}
