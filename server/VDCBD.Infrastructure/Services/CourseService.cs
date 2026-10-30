using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Course;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using Microsoft.EntityFrameworkCore;

namespace VDCBD.API.Services
{
    public class CourseService : ICourseService
    {
        private readonly AppDbContext _context;

        public CourseService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<CourseResponseDto>> GetAllCoursesAsync(bool publishedOnly = false, CancellationToken cancellationToken = default)
        {
            var query = _context.Courses.AsNoTracking().AsQueryable();

            if (publishedOnly)
            {
                query = query.Where(c => c.IsPublished);
            }

            var courses = await query.Select(c => new CourseResponseDto(
                c.Id,
                c.Title,
                c.Description,
                c.Price,
                c.VideoUrl,
                c.InstructorName,
                c.IsPublished,
                c.CreatedAt,
                c.UpdatedAt,
                c.ThumbnailUrl
            )).ToListAsync(cancellationToken);

            return courses;
        }

        public async Task<VDCBD.API.Common.PagedResult<CourseResponseDto>> GetPagedCoursesAsync(VDCBD.API.Common.PaginationParams pagination, bool publishedOnly = false, CancellationToken cancellationToken = default)
        {
            var query = _context.Courses.AsNoTracking().AsQueryable();

            if (publishedOnly)
            {
                query = query.Where(c => c.IsPublished);
            }

            var totalCount = await query.CountAsync(cancellationToken);
            var items = await query
                .OrderByDescending(c => c.CreatedAt)
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .Select(c => new CourseResponseDto(
                    c.Id,
                    c.Title,
                    c.Description,
                    c.Price,
                    c.VideoUrl,
                    c.InstructorName,
                    c.IsPublished,
                    c.CreatedAt,
                    c.UpdatedAt,
                    c.ThumbnailUrl
                )).ToListAsync(cancellationToken);

            return new VDCBD.API.Common.PagedResult<CourseResponseDto>(items, totalCount, pagination.PageNumber, pagination.PageSize);
        }

        public async Task<CourseSummaryDto> GetSummaryAsync(CancellationToken cancellationToken = default)
        {
            var totalCourses = await _context.Courses.CountAsync(cancellationToken);
            var publishedCount = await _context.Courses.CountAsync(c => c.IsPublished, cancellationToken);
            var draftCount = totalCourses - publishedCount;
            var totalEnrollments = await _context.Enrollments.CountAsync(e => e.IsActive, cancellationToken);

            return new CourseSummaryDto(totalCourses, publishedCount, draftCount, totalEnrollments);
        }

        public async Task<VDCBD.API.Common.PagedResult<CourseResponseDto>> GetAdminCoursesAsync(CourseFilterParams filterParams, CancellationToken cancellationToken = default)
        {
            var query = _context.Courses.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(filterParams.Search))
            {
                var term = filterParams.Search.Trim().ToLower();
                query = query.Where(c => c.Title.ToLower().Contains(term) ||
                                         (c.InstructorName != null && c.InstructorName.ToLower().Contains(term)) ||
                                         (c.Description != null && c.Description.ToLower().Contains(term)));
            }

            if (!string.IsNullOrWhiteSpace(filterParams.Status) && !filterParams.Status.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                if (filterParams.Status.Equals("published", StringComparison.OrdinalIgnoreCase))
                {
                    query = query.Where(c => c.IsPublished);
                }
                else if (filterParams.Status.Equals("draft", StringComparison.OrdinalIgnoreCase))
                {
                    query = query.Where(c => !c.IsPublished);
                }
            }

            if (!string.IsNullOrWhiteSpace(filterParams.Instructor) && !filterParams.Instructor.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(c => c.InstructorName == filterParams.Instructor);
            }

            query = filterParams.SortBy?.ToLower() switch
            {
                "oldest" => query.OrderBy(c => c.CreatedAt),
                "title" => query.OrderBy(c => c.Title),
                "price-asc" => query.OrderBy(c => c.Price),
                "price-desc" => query.OrderByDescending(c => c.Price),
                _ => query.OrderByDescending(c => c.CreatedAt)
            };

            var totalCount = await query.CountAsync(cancellationToken);
            var pageNumber = filterParams.PageNumber < 1 ? 1 : filterParams.PageNumber;
            var pageSize = filterParams.PageSize < 1 ? 9 : filterParams.PageSize;

            var items = await query
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(c => new CourseResponseDto(
                    c.Id,
                    c.Title,
                    c.Description,
                    c.Price,
                    c.VideoUrl,
                    c.InstructorName,
                    c.IsPublished,
                    c.CreatedAt,
                    c.UpdatedAt,
                    c.ThumbnailUrl,
                    c.Modules.Count,
                    c.Modules.SelectMany(m => m.VideoLessons).Count(),
                    _context.Enrollments.Count(e => e.CourseId == c.Id && e.IsActive),
                    c.VideoPublicId,
                    _context.Partners.Where(p => p.Name == c.InstructorName).Select(p => p.ImageUrl).FirstOrDefault()
                )).ToListAsync(cancellationToken);

            return new VDCBD.API.Common.PagedResult<CourseResponseDto>(items, totalCount, pageNumber, pageSize);
        }

        public async Task<IEnumerable<CourseResponseDto>> GetEnrolledCoursesAsync(string userId, CancellationToken cancellationToken = default)
        {
            var enrolledCourseIds = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.UserId == userId && e.IsActive)
                .Select(e => e.CourseId)
                .ToListAsync(cancellationToken);

            if (enrolledCourseIds.Count == 0)
            {
                return Enumerable.Empty<CourseResponseDto>();
            }

            return await _context.Courses
                .AsNoTracking()
                .Where(c => enrolledCourseIds.Contains(c.Id))
                .Select(c => new CourseResponseDto(
                    c.Id,
                    c.Title,
                    c.Description,
                    c.Price,
                    c.VideoUrl,
                    c.InstructorName,
                    c.IsPublished,
                    c.CreatedAt,
                    c.UpdatedAt,
                    c.ThumbnailUrl,
                    c.Modules.Count,
                    c.Modules.SelectMany(m => m.VideoLessons).Count(),
                    _context.Enrollments.Count(e => e.CourseId == c.Id && e.IsActive),
                    c.VideoPublicId
                )).ToListAsync(cancellationToken);
        }

        public async Task<CourseResponseDto> GetCourseByIdAsync(Guid id, CancellationToken cancellationToken = default)
        {
            var course = await _context.Courses
                .AsNoTracking()
                .Include(c => c.Modules)
                .ThenInclude(m => m.VideoLessons)
                .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

            if (course == null)
                throw new NotFoundException("Course not found.");

            var enrollmentCount = await _context.Enrollments.CountAsync(e => e.CourseId == id && e.IsActive, cancellationToken);
            var instructorImageUrl = await _context.Partners
                .Where(p => p.Name == course.InstructorName)
                .Select(p => p.ImageUrl)
                .FirstOrDefaultAsync(cancellationToken);

            return new CourseResponseDto(
                course.Id,
                course.Title,
                course.Description,
                course.Price,
                course.VideoUrl,
                course.InstructorName,
                course.IsPublished,
                course.CreatedAt,
                course.UpdatedAt,
                course.ThumbnailUrl,
                course.Modules.Count,
                course.Modules.SelectMany(m => m.VideoLessons).Count(),
                enrollmentCount,
                course.VideoPublicId,
                instructorImageUrl
            );
        }

        public async Task<CourseResponseDto> CreateCourseAsync(CreateCourseDto request, CancellationToken cancellationToken = default)
        {
            var course = new Course
            {
                Title = request.Title,
                Description = request.Description,
                Price = request.Price,
                VideoUrl = request.VideoUrl,
                VideoPublicId = request.VideoPublicId,
                InstructorName = request.InstructorName,
                ThumbnailUrl = request.ThumbnailUrl,
                IsPublished = request.IsPublished,
                CreatedAt = DateTimeOffset.UtcNow
            };

            _context.Courses.Add(course);
            await _context.SaveChangesAsync(cancellationToken);

            var instructorImageUrl = await _context.Partners
                .Where(p => p.Name == course.InstructorName)
                .Select(p => p.ImageUrl)
                .FirstOrDefaultAsync(cancellationToken);

            return new CourseResponseDto(
                course.Id,
                course.Title,
                course.Description,
                course.Price,
                course.VideoUrl,
                course.InstructorName,
                course.IsPublished,
                course.CreatedAt,
                course.UpdatedAt,
                course.ThumbnailUrl,
                0,
                0,
                0,
                course.VideoPublicId,
                instructorImageUrl
            );
        }

        public async Task<CourseResponseDto> UpdateCourseAsync(Guid id, UpdateCourseDto request, CancellationToken cancellationToken = default)
        {
            var course = await _context.Courses
                .Include(c => c.Modules)
                .ThenInclude(m => m.VideoLessons)
                .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

            if (course == null)
                throw new NotFoundException("Course not found.");

            if (request.Title != null) course.Title = request.Title;
            if (request.Description != null) course.Description = request.Description;
            if (request.Price.HasValue) course.Price = request.Price.Value;
            if (request.VideoUrl != null) course.VideoUrl = request.VideoUrl;
            if (request.VideoPublicId != null) course.VideoPublicId = request.VideoPublicId;
            if (request.InstructorName != null) course.InstructorName = request.InstructorName;
            if (request.ThumbnailUrl != null) course.ThumbnailUrl = request.ThumbnailUrl;
            if (request.IsPublished.HasValue) course.IsPublished = request.IsPublished.Value;

            course.UpdatedAt = DateTimeOffset.UtcNow;

            _context.Courses.Update(course);
            await _context.SaveChangesAsync(cancellationToken);

            var enrollmentCount = await _context.Enrollments.CountAsync(e => e.CourseId == id && e.IsActive, cancellationToken);
            var instructorImageUrl = await _context.Partners
                .Where(p => p.Name == course.InstructorName)
                .Select(p => p.ImageUrl)
                .FirstOrDefaultAsync(cancellationToken);

            return new CourseResponseDto(
                course.Id,
                course.Title,
                course.Description,
                course.Price,
                course.VideoUrl,
                course.InstructorName,
                course.IsPublished,
                course.CreatedAt,
                course.UpdatedAt,
                course.ThumbnailUrl,
                course.Modules.Count,
                course.Modules.SelectMany(m => m.VideoLessons).Count(),
                enrollmentCount,
                course.VideoPublicId,
                instructorImageUrl
            );
        }

        public async Task<bool> DeleteCourseAsync(Guid id, CancellationToken cancellationToken = default)
        {
            var course = await _context.Courses
                .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

            if (course == null)
                throw new NotFoundException("Course not found.");

            _context.Courses.Remove(course);
            await _context.SaveChangesAsync(cancellationToken);

            return true;
        }
    }
}
