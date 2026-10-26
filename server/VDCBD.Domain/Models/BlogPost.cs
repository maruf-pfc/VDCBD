using System;
using System.Collections.Generic;

namespace VDCBD.API.Models
{
    public class BlogPost
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string Content { get; set; } = string.Empty; // Rich text / Markdown content
        public string Summary { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public bool IsPublished { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public string? AuthorId { get; set; }
        public ApplicationUser? Author { get; set; }

        public ICollection<BlogComment> Comments { get; set; } = new List<BlogComment>();
    }
}
