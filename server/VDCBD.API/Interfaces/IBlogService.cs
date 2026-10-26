using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using VDCBD.API.DTOs.Blog;

namespace VDCBD.API.Interfaces
{
    public interface IBlogService
    {
        Task<IEnumerable<BlogPostResponseDto>> GetAllPostsAsync(bool publishedOnly = false);
        Task<VDCBD.API.Common.PagedResult<BlogPostResponseDto>> GetPagedPostsAsync(VDCBD.API.Common.PaginationParams pagination, bool publishedOnly = false);
        Task<BlogPostResponseDto> GetPostByIdAsync(Guid id);
        Task<BlogPostResponseDto> GetPostBySlugAsync(string slug);
        Task<BlogPostResponseDto> CreatePostAsync(BlogPostCreateDto request, string authorId);
        Task<BlogPostResponseDto> UpdatePostAsync(Guid id, BlogPostUpdateDto request);
        Task<bool> DeletePostAsync(Guid id);
        Task<BlogCommentResponseDto> AddCommentAsync(Guid postId, BlogCommentCreateDto request, string userId);
        Task<bool> DeleteCommentAsync(Guid commentId, string userId, bool isAdmin);
    }
}
