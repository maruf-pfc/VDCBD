using System;
using System.Collections.Generic;

namespace VDCBD.API.DTOs.Blog
{
    public class BlogCommentResponseDto
    {
        public Guid Id { get; set; }
        public Guid BlogPostId { get; set; }
        public string UserId { get; set; } = string.Empty;
        public string UserFullName { get; set; } = string.Empty;
        public string? UserProfilePictureUrl { get; set; }
        public string Content { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public Guid? ParentCommentId { get; set; }

        public List<BlogCommentResponseDto> Replies { get; set; } = new();
    }
}
