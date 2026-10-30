using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using VDCBD.API.DTOs.Course;

namespace VDCBD.API.Interfaces
{
    public interface ICourseService
    {
        Task<IEnumerable<CourseResponseDto>> GetAllCoursesAsync(bool publishedOnly = false, CancellationToken cancellationToken = default);
        Task<VDCBD.API.Common.PagedResult<CourseResponseDto>> GetPagedCoursesAsync(VDCBD.API.Common.PaginationParams pagination, bool publishedOnly = false, CancellationToken cancellationToken = default);
        Task<VDCBD.API.Common.PagedResult<CourseResponseDto>> GetAdminCoursesAsync(CourseFilterParams filterParams, CancellationToken cancellationToken = default);
        Task<CourseSummaryDto> GetSummaryAsync(CancellationToken cancellationToken = default);
        Task<IEnumerable<CourseResponseDto>> GetEnrolledCoursesAsync(string userId, CancellationToken cancellationToken = default);
        Task<CourseResponseDto> GetCourseByIdAsync(Guid id, CancellationToken cancellationToken = default);
        Task<CourseResponseDto> CreateCourseAsync(CreateCourseDto request, CancellationToken cancellationToken = default);
        Task<CourseResponseDto> UpdateCourseAsync(Guid id, UpdateCourseDto request, CancellationToken cancellationToken = default);
        Task<bool> DeleteCourseAsync(Guid id, CancellationToken cancellationToken = default);
    }
}
