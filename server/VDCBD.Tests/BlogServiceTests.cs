using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Blog;
using VDCBD.API.Models;
using VDCBD.API.Services;
using Xunit;

namespace VDCBD.Tests
{
    /// <summary>
    /// Unit tests for <see cref="BlogService"/> using an in-memory EF Core database.
    /// Each test class instance gets a fresh, isolated database so tests do not bleed state.
    /// </summary>
    public class BlogServiceTests : IDisposable
    {
        private readonly AppDbContext _context;
        private readonly BlogService _blogService;

        // Fixed author ID used across all helpers
        private const string AuthorId = "author-user-id";
        private const string OtherUserId = "other-user-id";

        public BlogServiceTests()
        {
            // Use a unique DB name per test instance to guarantee isolation
            var options = new DbContextOptionsBuilder<AppDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;

            _context = new AppDbContext(options);
            _blogService = new BlogService(_context);

            // Seed a minimal ApplicationUser so Author navigation doesn't return null
            _context.Users.Add(new ApplicationUser
            {
                Id = AuthorId,
                UserName = "admin@vdcbd.com",
                Email = "admin@vdcbd.com",
                FullName = "Admin User",
                IsActive = true
            });
            // Second user for cross-user comment authorization tests
            _context.Users.Add(new ApplicationUser
            {
                Id = OtherUserId,
                UserName = "other@vdcbd.com",
                Email = "other@vdcbd.com",
                FullName = "Other User",
                IsActive = true
            });
            _context.SaveChanges();
        }

        public void Dispose() => _context.Dispose();

        // ──────────────────────────────────────────────
        // Helper methods
        // ──────────────────────────────────────────────

        private BlogPostCreateDto MakeCreateDto(
            string title = "Test Article",
            string slug = "test-article",
            string? imageUrl = null,
            bool isPublished = true) => new()
        {
            Title = title,
            Slug = slug,
            Content = "## Content\nSome **markdown** body text for the article.",
            Summary = "A short summary of the article.",
            ImageUrl = imageUrl,
            IsPublished = isPublished,
        };

        private BlogPostUpdateDto MakeUpdateDto(
            string title = "Updated Article",
            string slug = "updated-article",
            bool isPublished = true) => new()
        {
            Title = title,
            Slug = slug,
            Content = "## Updated Content\nRevised body text.",
            Summary = "Updated summary.",
            IsPublished = isPublished,
        };

        private async Task<BlogPostResponseDto> SeedPostAsync(
            string title = "Test Article",
            string slug = "test-article",
            bool isPublished = true)
        {
            return await _blogService.CreatePostAsync(MakeCreateDto(title, slug, isPublished: isPublished), AuthorId);
        }

        // ──────────────────────────────────────────────
        // GetAllPostsAsync
        // ──────────────────────────────────────────────

        [Fact]
        public async Task GetAllPostsAsync_ReturnsAllPosts_WhenPublishedOnlyFalse()
        {
            // Arrange
            await SeedPostAsync("Draft Post", "draft-post", isPublished: false);
            await SeedPostAsync("Published Post", "published-post", isPublished: true);

            // Act
            var results = (await _blogService.GetAllPostsAsync(publishedOnly: false)).ToList();

            // Assert
            Assert.Equal(2, results.Count);
        }

        [Fact]
        public async Task GetAllPostsAsync_ReturnsOnlyPublished_WhenPublishedOnlyTrue()
        {
            // Arrange
            await SeedPostAsync("Draft Post", "draft-post", isPublished: false);
            await SeedPostAsync("Published Post", "published-post", isPublished: true);

            // Act
            var results = (await _blogService.GetAllPostsAsync(publishedOnly: true)).ToList();

            // Assert
            Assert.Single(results);
            Assert.True(results[0].IsPublished);
        }

        [Fact]
        public async Task GetAllPostsAsync_ReturnsPostsOrderedByNewestFirst()
        {
            // Arrange – manually insert posts with controlled timestamps
            _context.BlogPosts.Add(new BlogPost
            {
                Title = "Older Post", Slug = "older-post", Content = "c", Summary = "s",
                AuthorId = AuthorId,
                CreatedAt = DateTime.UtcNow.AddDays(-5),
                UpdatedAt = DateTime.UtcNow.AddDays(-5)
            });
            _context.BlogPosts.Add(new BlogPost
            {
                Title = "Newer Post", Slug = "newer-post", Content = "c", Summary = "s",
                AuthorId = AuthorId,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
            await _context.SaveChangesAsync();

            // Act
            var results = (await _blogService.GetAllPostsAsync()).ToList();

            // Assert
            Assert.Equal("Newer Post", results[0].Title);
            Assert.Equal("Older Post", results[1].Title);
        }

        [Fact]
        public async Task GetAllPostsAsync_ReturnsEmpty_WhenNoPosts()
        {
            var results = await _blogService.GetAllPostsAsync();
            Assert.Empty(results);
        }

        // ──────────────────────────────────────────────
        // GetPostByIdAsync
        // ──────────────────────────────────────────────

        [Fact]
        public async Task GetPostByIdAsync_ReturnsPost_WhenFound()
        {
            var created = await SeedPostAsync();
            var result = await _blogService.GetPostByIdAsync(created.Id);

            Assert.NotNull(result);
            Assert.Equal(created.Id, result.Id);
            Assert.Equal("Test Article", result.Title);
        }

        [Fact]
        public async Task GetPostByIdAsync_ThrowsNotFoundException_WhenNotFound()
        {
            await Assert.ThrowsAsync<NotFoundException>(() =>
                _blogService.GetPostByIdAsync(Guid.NewGuid()));
        }

        [Fact]
        public async Task GetPostByIdAsync_IncludesEmptyComments_WhenNoCommentsExist()
        {
            var created = await SeedPostAsync();
            var result = await _blogService.GetPostByIdAsync(created.Id);

            Assert.NotNull(result.Comments);
            Assert.Empty(result.Comments);
        }

        // ──────────────────────────────────────────────
        // GetPostBySlugAsync
        // ──────────────────────────────────────────────

        [Fact]
        public async Task GetPostBySlugAsync_ReturnsPost_WhenSlugMatches()
        {
            await SeedPostAsync(slug: "my-article");
            var result = await _blogService.GetPostBySlugAsync("my-article");

            Assert.NotNull(result);
            Assert.Equal("my-article", result.Slug);
        }

        [Fact]
        public async Task GetPostBySlugAsync_IsCaseInsensitive()
        {
            await SeedPostAsync(slug: "case-slug");
            var result = await _blogService.GetPostBySlugAsync("CASE-SLUG");
            Assert.NotNull(result);
        }

        [Fact]
        public async Task GetPostBySlugAsync_ThrowsNotFoundException_WhenSlugNotFound()
        {
            await Assert.ThrowsAsync<NotFoundException>(() =>
                _blogService.GetPostBySlugAsync("nonexistent-slug"));
        }

        // ──────────────────────────────────────────────
        // CreatePostAsync
        // ──────────────────────────────────────────────

        [Fact]
        public async Task CreatePostAsync_CreatesPost_WithCorrectFields()
        {
            var dto = MakeCreateDto(title: "New Article", slug: "new-article", imageUrl: "https://img.example.com/pic.jpg");
            var result = await _blogService.CreatePostAsync(dto, AuthorId);

            Assert.NotEqual(Guid.Empty, result.Id);
            Assert.Equal("New Article", result.Title);
            Assert.Equal("new-article", result.Slug);
            Assert.Equal("https://img.example.com/pic.jpg", result.ImageUrl);
            Assert.Equal(AuthorId, result.AuthorId);
            Assert.Equal("Admin User", result.AuthorName);
        }

        [Fact]
        public async Task CreatePostAsync_NormalizesSlugToLowercase()
        {
            var dto = MakeCreateDto(slug: "UPPERCASE-SLUG");
            var result = await _blogService.CreatePostAsync(dto, AuthorId);
            Assert.Equal("uppercase-slug", result.Slug);
        }

        [Fact]
        public async Task CreatePostAsync_NormalizesSlugSpacesToHyphens()
        {
            var dto = MakeCreateDto(slug: "slug with spaces");
            var result = await _blogService.CreatePostAsync(dto, AuthorId);
            Assert.Equal("slug-with-spaces", result.Slug);
        }

        [Fact]
        public async Task CreatePostAsync_ThrowsApiException_WhenSlugAlreadyExists()
        {
            await SeedPostAsync(slug: "duplicate-slug");

            var ex = await Assert.ThrowsAsync<ApiException>(() =>
                _blogService.CreatePostAsync(MakeCreateDto(slug: "duplicate-slug"), AuthorId));

            Assert.Contains("already exists", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact]
        public async Task CreatePostAsync_SlugUniquenessCheck_IsCaseInsensitive()
        {
            await SeedPostAsync(slug: "my-slug");

            // Attempting to create with uppercase version of the same slug
            await Assert.ThrowsAsync<ApiException>(() =>
                _blogService.CreatePostAsync(MakeCreateDto(slug: "MY-SLUG"), AuthorId));
        }

        // ──────────────────────────────────────────────
        // UpdatePostAsync
        // ──────────────────────────────────────────────

        [Fact]
        public async Task UpdatePostAsync_UpdatesAllFields()
        {
            var created = await SeedPostAsync();
            var updateDto = MakeUpdateDto(title: "Changed Title", slug: "changed-slug");

            var result = await _blogService.UpdatePostAsync(created.Id, updateDto);

            Assert.Equal("Changed Title", result.Title);
            Assert.Equal("changed-slug", result.Slug);
            Assert.Equal("Updated summary.", result.Summary);
        }

        [Fact]
        public async Task UpdatePostAsync_ThrowsNotFoundException_WhenPostNotFound()
        {
            await Assert.ThrowsAsync<NotFoundException>(() =>
                _blogService.UpdatePostAsync(Guid.NewGuid(), MakeUpdateDto()));
        }

        [Fact]
        public async Task UpdatePostAsync_ThrowsApiException_WhenSlugConflictsWithAnotherPost()
        {
            var post1 = await SeedPostAsync("Post 1", "post-1");
            await SeedPostAsync("Post 2", "post-2");

            // Try to update post1 with post2's slug
            var ex = await Assert.ThrowsAsync<ApiException>(() =>
                _blogService.UpdatePostAsync(post1.Id, MakeUpdateDto(slug: "post-2")));

            Assert.Contains("already exists", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact]
        public async Task UpdatePostAsync_AllowsSameSlugOnSamePost()
        {
            // A post should be allowed to be updated keeping its own slug
            var created = await SeedPostAsync("Original Title", "original-slug");
            var result = await _blogService.UpdatePostAsync(created.Id,
                MakeUpdateDto(title: "Updated Title", slug: "original-slug"));

            Assert.Equal("Updated Title", result.Title);
            Assert.Equal("original-slug", result.Slug);
        }

        [Fact]
        public async Task UpdatePostAsync_CanTogglePublishedStatus()
        {
            var created = await SeedPostAsync(isPublished: true);
            var updateDto = MakeUpdateDto(slug: "test-article");
            updateDto.IsPublished = false;

            var result = await _blogService.UpdatePostAsync(created.Id, updateDto);
            Assert.False(result.IsPublished);
        }

        // ──────────────────────────────────────────────
        // DeletePostAsync
        // ──────────────────────────────────────────────

        [Fact]
        public async Task DeletePostAsync_ReturnsTrueAndRemovesPost()
        {
            var created = await SeedPostAsync();

            var deleted = await _blogService.DeletePostAsync(created.Id);

            Assert.True(deleted);
            Assert.False(await _context.BlogPosts.AnyAsync(b => b.Id == created.Id));
        }

        [Fact]
        public async Task DeletePostAsync_ReturnsFalse_WhenPostDoesNotExist()
        {
            var result = await _blogService.DeletePostAsync(Guid.NewGuid());
            Assert.False(result);
        }

        [Fact]
        public async Task DeletePostAsync_CascadesDeleteToComments()
        {
            var created = await SeedPostAsync();

            // Add a comment directly through context
            var comment = new BlogComment
            {
                BlogPostId = created.Id,
                UserId = AuthorId,
                Content = "A comment",
                CreatedAt = DateTime.UtcNow
            };
            _context.BlogComments.Add(comment);
            await _context.SaveChangesAsync();

            await _blogService.DeletePostAsync(created.Id);

            // Comment should be gone because of cascade delete
            Assert.False(await _context.BlogComments.AnyAsync(c => c.BlogPostId == created.Id));
        }

        // ──────────────────────────────────────────────
        // AddCommentAsync
        // ──────────────────────────────────────────────

        [Fact]
        public async Task AddCommentAsync_AddsTopLevelComment_Successfully()
        {
            var post = await SeedPostAsync();
            var dto = new BlogCommentCreateDto { Content = "Great article!" };

            var result = await _blogService.AddCommentAsync(post.Id, dto, AuthorId);

            Assert.NotEqual(Guid.Empty, result.Id);
            Assert.Equal(post.Id, result.BlogPostId);
            Assert.Equal(AuthorId, result.UserId);
            Assert.Equal("Great article!", result.Content);
            Assert.Null(result.ParentCommentId);
        }

        [Fact]
        public async Task AddCommentAsync_ThrowsNotFoundException_WhenPostDoesNotExist()
        {
            var dto = new BlogCommentCreateDto { Content = "Orphan comment" };
            await Assert.ThrowsAsync<NotFoundException>(() =>
                _blogService.AddCommentAsync(Guid.NewGuid(), dto, AuthorId));
        }

        [Fact]
        public async Task AddCommentAsync_AddsReply_WithValidParentCommentId()
        {
            var post = await SeedPostAsync();
            var topComment = await _blogService.AddCommentAsync(
                post.Id, new BlogCommentCreateDto { Content = "Top comment" }, AuthorId);

            var replyDto = new BlogCommentCreateDto
            {
                Content = "A reply",
                ParentCommentId = topComment.Id
            };
            var reply = await _blogService.AddCommentAsync(post.Id, replyDto, OtherUserId);

            Assert.Equal(topComment.Id, reply.ParentCommentId);
        }

        [Fact]
        public async Task AddCommentAsync_ThrowsApiException_WhenParentCommentNotOnSamePost()
        {
            var post1 = await SeedPostAsync("Post 1", "post-1");
            var post2 = await SeedPostAsync("Post 2", "post-2");

            // Add comment to post1
            var post1Comment = await _blogService.AddCommentAsync(
                post1.Id, new BlogCommentCreateDto { Content = "Post1 comment" }, AuthorId);

            // Try to reply to post1's comment but on post2 — should fail
            var dto = new BlogCommentCreateDto
            {
                Content = "Invalid reply",
                ParentCommentId = post1Comment.Id
            };

            await Assert.ThrowsAsync<ApiException>(() =>
                _blogService.AddCommentAsync(post2.Id, dto, OtherUserId));
        }

        [Fact]
        public async Task AddCommentAsync_PopulatesAuthorDetails_InResponse()
        {
            var post = await SeedPostAsync();
            var dto = new BlogCommentCreateDto { Content = "Hello!" };

            var result = await _blogService.AddCommentAsync(post.Id, dto, AuthorId);

            Assert.Equal("Admin User", result.UserFullName);
        }

        // ──────────────────────────────────────────────
        // DeleteCommentAsync
        // ──────────────────────────────────────────────

        [Fact]
        public async Task DeleteCommentAsync_ReturnsTrueAndDeletesComment_WhenOwner()
        {
            var post = await SeedPostAsync();
            var comment = await _blogService.AddCommentAsync(
                post.Id, new BlogCommentCreateDto { Content = "My comment" }, AuthorId);

            var result = await _blogService.DeleteCommentAsync(comment.Id, AuthorId, isAdmin: false);

            Assert.True(result);
            Assert.False(await _context.BlogComments.AnyAsync(c => c.Id == comment.Id));
        }

        [Fact]
        public async Task DeleteCommentAsync_ReturnsTrueAndDeletesComment_WhenAdmin()
        {
            var post = await SeedPostAsync();
            // Comment was written by OtherUserId
            var comment = await _blogService.AddCommentAsync(
                post.Id, new BlogCommentCreateDto { Content = "Other's comment" }, OtherUserId);

            // Admin (AuthorId) deletes it
            var result = await _blogService.DeleteCommentAsync(comment.Id, AuthorId, isAdmin: true);

            Assert.True(result);
        }

        [Fact]
        public async Task DeleteCommentAsync_ThrowsApiException_WhenNeitherOwnerNorAdmin()
        {
            var post = await SeedPostAsync();
            var comment = await _blogService.AddCommentAsync(
                post.Id, new BlogCommentCreateDto { Content = "Owner's comment" }, AuthorId);

            // OtherUserId tries to delete AuthorId's comment without admin
            var ex = await Assert.ThrowsAsync<ApiException>(() =>
                _blogService.DeleteCommentAsync(comment.Id, OtherUserId, isAdmin: false));

            Assert.Equal(403, ex.StatusCode);
        }

        [Fact]
        public async Task DeleteCommentAsync_ReturnsFalse_WhenCommentDoesNotExist()
        {
            var result = await _blogService.DeleteCommentAsync(Guid.NewGuid(), AuthorId, isAdmin: false);
            Assert.False(result);
        }

        // ──────────────────────────────────────────────
        // Comment tree / reply mapping (GetPostByIdAsync)
        // ──────────────────────────────────────────────

        [Fact]
        public async Task GetPostByIdAsync_BuildsNestedCommentTree()
        {
            var post = await SeedPostAsync();

            // Add a top-level comment
            var top = await _blogService.AddCommentAsync(
                post.Id, new BlogCommentCreateDto { Content = "Top level" }, AuthorId);

            // Add a reply to it
            await _blogService.AddCommentAsync(
                post.Id,
                new BlogCommentCreateDto { Content = "Reply to top", ParentCommentId = top.Id },
                AuthorId);

            // Fetch the full post with comments
            var result = await _blogService.GetPostByIdAsync(post.Id);

            Assert.Single(result.Comments);                          // Only 1 top-level comment
            Assert.Single(result.Comments[0].Replies);               // Which has 1 reply
            Assert.Equal("Reply to top", result.Comments[0].Replies[0].Content);
        }

        [Fact]
        public async Task GetPostByIdAsync_Discussion_Count_ReflectsOnlyTopLevelComments()
        {
            var post = await SeedPostAsync();

            var top = await _blogService.AddCommentAsync(
                post.Id, new BlogCommentCreateDto { Content = "Top" }, AuthorId);

            await _blogService.AddCommentAsync(
                post.Id,
                new BlogCommentCreateDto { Content = "Reply", ParentCommentId = top.Id },
                AuthorId);

            var result = await _blogService.GetPostByIdAsync(post.Id);

            // Frontend counts `post.comments.length` which is only top-level in the tree
            Assert.Single(result.Comments);
        }
    }
}
