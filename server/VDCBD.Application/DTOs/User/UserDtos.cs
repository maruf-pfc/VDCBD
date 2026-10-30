using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.DTOs.User
{
    public class UserFilterParams
    {
        public string? Search { get; set; }
        public string? Role { get; set; }
        public string? Status { get; set; }
        public string? SortBy { get; set; } = "newest";
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public int PageNumber { get; set; } = 1;
        public int PageSize { get; set; } = 8;
    }

    public class UserSummaryDto
    {
        public int TotalUsers { get; set; }
        public int StudentCount { get; set; }
        public int InstructorCount { get; set; }
        public int AdminCount { get; set; }
        public double GrowthRateMonth { get; set; }
    }

    public class UserActivityDto
    {
        public string Id { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty; // "registration", "enrollment", "payment", "certificate", "update"
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime Timestamp { get; set; }
        public string? Icon { get; set; }
    }

    public class UserEnrollmentDto
    {
        public Guid CourseId { get; set; }
        public string CourseTitle { get; set; } = string.Empty;
        public string? ThumbnailUrl { get; set; }
        public string? InstructorName { get; set; }
        public decimal Price { get; set; }
        public DateTime EnrolledAt { get; set; }
        public int CompletedLessonsCount { get; set; }
        public int TotalLessonsCount { get; set; }
        public int ProgressPercentage { get; set; }
        public string? CertificateNumber { get; set; }
        public string? CertificateUrl { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class UserDetailDto
    {
        public string Id { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public string Role { get; set; } = "User";
        public string? ProfilePictureUrl { get; set; }
        public bool IsActive { get; set; }
        public bool EmailConfirmed { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public string UserCode { get; set; } = string.Empty;
        public List<UserEnrollmentDto> EnrolledCourses { get; set; } = new();
        public List<UserActivityDto> Activities { get; set; } = new();
    }

    public class CreateUserDto
    {
        [Required]
        public string FullName { get; set; } = string.Empty;

        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        public string? PhoneNumber { get; set; }

        [Required]
        [MinLength(6)]
        public string Password { get; set; } = string.Empty;

        public string Role { get; set; } = "Student";
        public bool IsActive { get; set; } = true;
        public string? ProfilePictureUrl { get; set; }
    }

    public class UpdateUserDto
    {
        [Required]
        public string FullName { get; set; } = string.Empty;

        public string? PhoneNumber { get; set; }

        [Required]
        public string Role { get; set; } = "Student";

        public bool IsActive { get; set; } = true;
        public string? ProfilePictureUrl { get; set; }
    }

    public class AdminResetPasswordDto
    {
        [Required]
        [MinLength(6)]
        public string NewPassword { get; set; } = string.Empty;
    }

    public class BulkStatusDto
    {
        [Required]
        public List<string> UserIds { get; set; } = new();

        [Required]
        public bool IsActive { get; set; }
    }

    public class BulkDeleteDto
    {
        [Required]
        public List<string> UserIds { get; set; } = new();
    }

    public class UpdateRoleDto
    {
        public string Role { get; set; } = string.Empty;
    }

    public class UpdateStatusDto
    {
        public bool IsActive { get; set; }
    }

    public class ManualEnrollDto
    {
        public Guid CourseId { get; set; }
    }
}
