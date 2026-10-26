using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.Models
{
    public class Partner
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(200)]
        public string? NameBn { get; set; }

        // Role for Team Partners, Sector for Corporate Partners
        [MaxLength(200)]
        public string? RoleOrSector { get; set; }

        [MaxLength(200)]
        public string? RoleOrSectorBn { get; set; }

        // "Corporate" for Supported & Trusted By; "Team" for Team / Leadership Partners
        [Required]
        [MaxLength(50)]
        public string Category { get; set; } = "Team";

        [MaxLength(500)]
        public string? ImageUrl { get; set; }

        [MaxLength(100)]
        public string? ImagePublicId { get; set; }

        [MaxLength(100)]
        public string? Department { get; set; }

        [MaxLength(100)]
        public string? DepartmentBn { get; set; }

        [MaxLength(200)]
        public string? Specialty { get; set; }

        [MaxLength(200)]
        public string? SpecialtyBn { get; set; }

        [MaxLength(300)]
        public string? LinkedinUrl { get; set; }

        [MaxLength(200)]
        public string? Email { get; set; }

        [MaxLength(50)]
        public string? Level { get; set; } // founder, director, engineer, surveyor

        public int DisplayOrder { get; set; } = 0;

        public bool IsActive { get; set; } = true;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
    }
}
