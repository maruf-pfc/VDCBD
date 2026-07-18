using System;
using System.Collections.Generic;

namespace VDCBD.API.Models
{
    public class BlogComment
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid BlogPostId { get; set; }
        public BlogPost? BlogPost { get; set; }

        public string UserId { get; set; } = string.Empty;
        public ApplicationUser? User { get; set; }

        public string Content { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Recursive self-referencing relationship for replies
        public Guid? ParentCommentId { get; set; }
        public BlogComment? ParentComment { get; set; }

        public ICollection<BlogComment> Replies { get; set; } = new List<BlogComment>();
    }
}
