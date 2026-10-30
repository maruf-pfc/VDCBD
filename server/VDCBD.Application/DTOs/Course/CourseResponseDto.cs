using System;

namespace VDCBD.API.DTOs.Course
{
    public sealed record CourseResponseDto(
        Guid Id,
        string Title,
        string Description,
        decimal Price,
        string? VideoUrl,
        string? InstructorName,
        bool IsPublished,
        DateTimeOffset CreatedAt,
        DateTimeOffset? UpdatedAt,
        string? ThumbnailUrl = null,
        int ModuleCount = 0,
        int LessonCount = 0,
        int EnrollmentCount = 0,
        string? VideoPublicId = null,
        string? InstructorImageUrl = null
    );
}
