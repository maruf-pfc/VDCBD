using System;
using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.DTOs.Blog
{
    public class BlogCommentCreateDto
    {
        [Required]
        public string Content { get; set; } = string.Empty;

        public Guid? ParentCommentId { get; set; }
    }
}
