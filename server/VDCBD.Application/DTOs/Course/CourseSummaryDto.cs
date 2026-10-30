namespace VDCBD.API.DTOs.Course
{
    public sealed record CourseSummaryDto(
        int TotalCourses,
        int PublishedCount,
        int DraftCount,
        int TotalEnrollments
    );
}
