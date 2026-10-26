using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.DTOs.Partner
{
    public class CreatePartnerDto
    {
        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(200)]
        public string? NameBn { get; set; }

        [MaxLength(200)]
        public string? RoleOrSector { get; set; }

        [MaxLength(200)]
        public string? RoleOrSectorBn { get; set; }

        [Required]
        [MaxLength(50)]
        public string Category { get; set; } = "Team"; // "Corporate" or "Team"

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
        public string? Level { get; set; }

        public int DisplayOrder { get; set; } = 0;

        public bool IsActive { get; set; } = true;
    }

    public class UpdatePartnerDto : CreatePartnerDto
    {
    }

    public class PartnerResponseDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? NameBn { get; set; }
        public string? RoleOrSector { get; set; }
        public string? RoleOrSectorBn { get; set; }
        public string Category { get; set; } = "Team";
        public string? ImageUrl { get; set; }
        public string? ImagePublicId { get; set; }
        public string? Department { get; set; }
        public string? DepartmentBn { get; set; }
        public string? Specialty { get; set; }
        public string? SpecialtyBn { get; set; }
        public string? LinkedinUrl { get; set; }
        public string? Email { get; set; }
        public string? Level { get; set; }
        public int DisplayOrder { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
