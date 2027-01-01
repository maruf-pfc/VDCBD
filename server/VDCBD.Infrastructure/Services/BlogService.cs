using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Blog;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;

namespace VDCBD.API.Services
{
    public class BlogService : IBlogService
    {
        private readonly AppDbContext _context;

        public BlogService(AppDbContext context)
        {
            _context = context;
        }

        private static BlogPostResponseDto MapToPostDto(BlogPost post)
        {
            var dto = new BlogPostResponseDto
            {
                Id = post.Id,
                Title = post.Title,
                Slug = post.Slug,
                Content = post.Content,
                Summary = post.Summary,
                ImageUrl = post.ImageUrl,
                IsPublished = post.IsPublished,
                CreatedAt = post.CreatedAt,
                UpdatedAt = post.UpdatedAt,
                AuthorId = post.AuthorId,
                AuthorName = post.Author?.FullName ?? "Administrator"
            };

            if (post.Comments != null && post.Comments.Any())
            {
                // We map only top-level comments first, then populate replies recursively
                var topLevelComments = post.Comments
                    .Where(c => c.ParentCommentId == null)
                    .OrderBy(c => c.CreatedAt)
                    .ToList();

                dto.Comments = topLevelComments.Select(c => MapToCommentDto(c, post.Comments)).ToList();
            }

            return dto;
        }

        private const int MaxCommentDepth = 10;

        private static BlogCommentResponseDto MapToCommentDto(BlogComment comment, IEnumerable<BlogComment> allComments, int depth = 0)
        {
            var dto = new BlogCommentResponseDto
            {
                Id = comment.Id,
                BlogPostId = comment.BlogPostId,
                UserId = comment.UserId,
                UserFullName = comment.User?.FullName ?? "Anonymous User",
                UserProfilePictureUrl = comment.User?.ProfilePictureUrl,
                Content = comment.Content,
                CreatedAt = comment.CreatedAt,
                ParentCommentId = comment.ParentCommentId
            };

            if (depth >= MaxCommentDepth)
                return dto;

            // Find all replies belonging to this comment
            var replies = allComments
                .Where(c => c.ParentCommentId == comment.Id)
                .OrderBy(c => c.CreatedAt)
                .ToList();

            if (replies.Any())
            {
                dto.Replies = replies.Select(r => MapToCommentDto(r, allComments, depth + 1)).ToList();
            }

            return dto;
        }

        public async Task<IEnumerable<BlogPostResponseDto>> GetAllPostsAsync(bool publishedOnly = false)
        {
            var query = _context.BlogPosts
                .Include(b => b.Author)
                .AsQueryable();

            if (publishedOnly)
                query = query.Where(b => b.IsPublished);

            var posts = await query
                .OrderByDescending(b => b.CreatedAt)
                .ToListAsync();

            // We do not map full comment trees for the list view to stay performant
            return posts.Select(p => new BlogPostResponseDto
            {
                Id = p.Id,
                Title = p.Title,
                Slug = p.Slug,
                Content = p.Content,
                Summary = p.Summary,
                ImageUrl = p.ImageUrl,
                IsPublished = p.IsPublished,
                CreatedAt = p.CreatedAt,
                UpdatedAt = p.UpdatedAt,
                AuthorId = p.AuthorId,
                AuthorName = p.Author?.FullName ?? "Administrator"
            });
        }

        public async Task<VDCBD.API.Common.PagedResult<BlogPostResponseDto>> GetPagedPostsAsync(VDCBD.API.Common.PaginationParams pagination, bool publishedOnly = false)
        {
            var query = _context.BlogPosts
                .AsNoTracking()
                .Include(b => b.Author)
                .AsQueryable();

            if (publishedOnly)
                query = query.Where(b => b.IsPublished);

            var totalCount = await query.CountAsync();
            var posts = await query
                .OrderByDescending(b => b.CreatedAt)
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .Select(p => new BlogPostResponseDto
                {
                    Id = p.Id,
                    Title = p.Title,
                    Slug = p.Slug,
                    Content = p.Content,
                    Summary = p.Summary,
                    ImageUrl = p.ImageUrl,
                    IsPublished = p.IsPublished,
                    CreatedAt = p.CreatedAt,
                    UpdatedAt = p.UpdatedAt,
                    AuthorId = p.AuthorId,
                    AuthorName = p.Author != null ? p.Author.FullName : "Administrator"
                })
                .ToListAsync();

            return new VDCBD.API.Common.PagedResult<BlogPostResponseDto>(posts, totalCount, pagination.PageNumber, pagination.PageSize);
        }

        public async Task<BlogPostResponseDto> GetPostByIdAsync(Guid id)
        {
            var post = await _context.BlogPosts
                .Include(b => b.Author)
                .Include(b => b.Comments)
                    .ThenInclude(c => c.User)
                .FirstOrDefaultAsync(b => b.Id == id)
                ?? throw new NotFoundException("Blog post not found.");

            return MapToPostDto(post);
        }

        public async Task<BlogPostResponseDto> GetPostBySlugAsync(string slug)
        {
            var post = await _context.BlogPosts
                .Include(b => b.Author)
                .Include(b => b.Comments)
                    .ThenInclude(c => c.User)
                .FirstOrDefaultAsync(b => b.Slug.ToLower() == slug.ToLower())
                ?? throw new NotFoundException("Blog post not found.");

            return MapToPostDto(post);
        }

        public async Task<BlogPostResponseDto> CreatePostAsync(BlogPostCreateDto request, string authorId)
        {
            // Verify if slug is unique
            if (await _context.BlogPosts.AnyAsync(b => b.Slug.ToLower() == request.Slug.ToLower()))
            {
                throw new ApiException("A blog post with this slug already exists.");
            }

            var post = new BlogPost
            {
                Title = request.Title,
                Slug = request.Slug.ToLower().Replace(" ", "-"),
                Content = request.Content,
                Summary = request.Summary,
                ImageUrl = request.ImageUrl,
                IsPublished = request.IsPublished,
                AuthorId = authorId,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _context.BlogPosts.Add(post);
            await _context.SaveChangesAsync();

            // Fetch again with Author details
            return await GetPostByIdAsync(post.Id);
        }

        public async Task<BlogPostResponseDto> UpdatePostAsync(Guid id, BlogPostUpdateDto request)
        {
            var post = await _context.BlogPosts.FindAsync(id)
                ?? throw new NotFoundException("Blog post not found.");

            // Verify if slug is unique (excluding current post)
            if (post.Slug.ToLower() != request.Slug.ToLower() &&
                await _context.BlogPosts.AnyAsync(b => b.Slug.ToLower() == request.Slug.ToLower() && b.Id != id))
            {
                throw new ApiException("A blog post with this slug already exists.");
            }

            post.Title = request.Title;
            post.Slug = request.Slug.ToLower().Replace(" ", "-");
            post.Content = request.Content;
            post.Summary = request.Summary;
            post.ImageUrl = request.ImageUrl;
            post.IsPublished = request.IsPublished;
            post.UpdatedAt = DateTime.UtcNow;

            _context.BlogPosts.Update(post);
            await _context.SaveChangesAsync();

            return await GetPostByIdAsync(post.Id);
        }

        public async Task<bool> DeletePostAsync(Guid id)
        {
            var post = await _context.BlogPosts.FindAsync(id);
            if (post == null) return false;

            _context.BlogPosts.Remove(post);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<BlogCommentResponseDto> AddCommentAsync(Guid postId, BlogCommentCreateDto request, string userId)
        {
            // Verify if post exists
            var postExists = await _context.BlogPosts.AnyAsync(b => b.Id == postId && b.IsPublished);
            if (!postExists)
            {
                throw new NotFoundException("Blog post not found.");
            }

            // Verify parent comment if any
            if (request.ParentCommentId.HasValue)
            {
                var parentExists = await _context.BlogComments.AnyAsync(c => c.Id == request.ParentCommentId.Value && c.BlogPostId == postId);
                if (!parentExists)
                {
                    throw new ApiException("Parent comment not found.");
                }
            }

            var comment = new BlogComment
            {
                BlogPostId = postId,
                UserId = userId,
                Content = request.Content,
                ParentCommentId = request.ParentCommentId,
                CreatedAt = DateTime.UtcNow
            };

            _context.BlogComments.Add(comment);
            await _context.SaveChangesAsync();

            // Load user data for returned DTO
            var commentWithUser = await _context.BlogComments
                .Include(c => c.User)
                .FirstAsync(c => c.Id == comment.Id);

            return new BlogCommentResponseDto
            {
                Id = commentWithUser.Id,
                BlogPostId = commentWithUser.BlogPostId,
                UserId = commentWithUser.UserId,
                UserFullName = commentWithUser.User?.FullName ?? "Anonymous User",
                UserProfilePictureUrl = commentWithUser.User?.ProfilePictureUrl,
                Content = commentWithUser.Content,
                CreatedAt = commentWithUser.CreatedAt,
                ParentCommentId = commentWithUser.ParentCommentId
            };
        }

        public async Task<bool> DeleteCommentAsync(Guid commentId, string userId, bool isAdmin)
        {
            var comment = await _context.BlogComments.FindAsync(commentId);
            if (comment == null) return false;

            // Only comment author or admin can delete comment
            if (comment.UserId != userId && !isAdmin)
            {
                throw new ApiException("You are not authorized to delete this comment.", 403);
            }

            _context.BlogComments.Remove(comment);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
