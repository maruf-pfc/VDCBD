using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Lesson;
using VDCBD.API.DTOs.Module;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using Microsoft.EntityFrameworkCore;

namespace VDCBD.API.Services
{
    public class CourseModuleService : ICourseModuleService
    {
        private readonly AppDbContext _context;

        public CourseModuleService(AppDbContext context)
        {
            _context = context;
        }

        // ── Modules ──────────────────────────────────────────────────────────────

        public async Task<IEnumerable<ModuleResponseDto>> GetModulesByCourseAsync(Guid courseId, string? userId = null, bool isAdmin = false)
        {
            var course = await _context.Courses.AsNoTracking().FirstOrDefaultAsync(c => c.Id == courseId);
            if (course == null || (!isAdmin && !course.IsPublished))
                throw new NotFoundException("Course not found.");

            var enrolled = isAdmin || (userId != null && await _context.Enrollments
                .AnyAsync(e => e.CourseId == courseId && e.UserId == userId && e.IsActive));
            var modules = await _context.CourseModules.AsNoTracking()
                .Where(m => m.CourseId == courseId && (isAdmin || m.IsPublished))
                .OrderBy(m => m.Order).ThenBy(m => m.Id)
                .Include(m => m.VideoLessons)
                .Include(m => m.ResourceLinks)
                .ToListAsync();

            return modules.Select((module, index) =>
            {
                var dto = MapModuleToDto(module);
                if (!isAdmin)
                    dto.VideoLessons.RemoveAll(v => !v.IsPublished);

                // Preserve the existing first-module video preview, not private resources.
                if (!enrolled && index != 0)
                    foreach (var lesson in dto.VideoLessons)
                        lesson.VideoUrl = string.Empty;

                if (!enrolled)
                    dto.ResourceLinks.Clear();

                return dto;
            }).ToList();
        }

        public async Task<ModuleResponseDto> GetModuleByIdAsync(Guid id, string? userId = null, bool isAdmin = false)
        {
            var module = await _context.CourseModules.AsNoTracking().FirstOrDefaultAsync(m => m.Id == id);
            if (module == null) throw new NotFoundException("Module not found.");

            var modules = await GetModulesByCourseAsync(module.CourseId, userId, isAdmin);
            return modules.FirstOrDefault(m => m.Id == id)
                ?? throw new NotFoundException("Module not found.");
        }

        public async Task<ModuleResponseDto> CreateModuleAsync(CreateModuleDto request)
        {
            var course = await _context.Courses.FindAsync(request.CourseId);
            if (course == null) throw new NotFoundException("Course not found.");

            var module = new CourseModule
            {
                CourseId = request.CourseId,
                Title = request.Title,
                Description = request.Description,
                Order = request.Order,
                IsPublished = request.IsPublished,
                CreatedAt = DateTime.UtcNow
            };

            _context.CourseModules.Add(module);
            await _context.SaveChangesAsync();

            return MapModuleToDto(module);
        }

        public async Task<ModuleResponseDto> UpdateModuleAsync(Guid id, UpdateModuleDto request)
        {
            var module = await _context.CourseModules
                .Include(m => m.VideoLessons)
                .Include(m => m.ResourceLinks)
                .FirstOrDefaultAsync(m => m.Id == id);

            if (module == null) throw new NotFoundException("Module not found.");

            if (request.Title != null) module.Title = request.Title;
            if (request.Description != null) module.Description = request.Description;
            if (request.Order.HasValue) module.Order = request.Order.Value;
            if (request.IsPublished.HasValue) module.IsPublished = request.IsPublished.Value;

            module.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return MapModuleToDto(module);
        }

        public async Task<bool> DeleteModuleAsync(Guid id)
        {
            var module = await _context.CourseModules.FindAsync(id);
            if (module == null) throw new NotFoundException("Module not found.");

            _context.CourseModules.Remove(module);
            await _context.SaveChangesAsync();
            return true;
        }

        // ── Lessons ──────────────────────────────────────────────────────────────

        public async Task<LessonResponseDto> AddLessonAsync(CreateLessonDto request)
        {
            var module = await _context.CourseModules.FindAsync(request.ModuleId);
            if (module == null) throw new NotFoundException("Module not found.");

            if (!string.IsNullOrWhiteSpace(request.VideoUrl) && !IsWebUrl(request.VideoUrl))
                throw new ApiException("Video URL must use HTTP or HTTPS.", 400);

            var lesson = new VideoLesson
            {
                ModuleId = request.ModuleId,
                Title = request.Title,
                VideoUrl = request.VideoUrl,
                VideoPublicId = request.VideoPublicId,
                DurationInSeconds = request.DurationInSeconds,
                Order = request.Order,
                IsPublished = request.IsPublished,
                CreatedAt = DateTime.UtcNow
            };

            _context.VideoLessons.Add(lesson);
            await _context.SaveChangesAsync();

            return MapLessonToDto(lesson);
        }

        public async Task<LessonResponseDto> UpdateLessonAsync(Guid id, UpdateLessonDto request)
        {
            var lesson = await _context.VideoLessons.FindAsync(id);
            if (lesson == null) throw new NotFoundException("Lesson not found.");

            if (request.Title != null) lesson.Title = request.Title;
            if (request.VideoUrl != null)
            {
                if (!string.IsNullOrWhiteSpace(request.VideoUrl) && !IsWebUrl(request.VideoUrl))
                    throw new ApiException("Video URL must use HTTP or HTTPS.", 400);
                lesson.VideoUrl = request.VideoUrl;
            }
            if (request.VideoPublicId != null) lesson.VideoPublicId = request.VideoPublicId;
            if (request.DurationInSeconds.HasValue) lesson.DurationInSeconds = request.DurationInSeconds.Value;
            if (request.Order.HasValue) lesson.Order = request.Order.Value;
            if (request.IsPublished.HasValue) lesson.IsPublished = request.IsPublished.Value;

            lesson.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return MapLessonToDto(lesson);
        }

        public async Task<bool> DeleteLessonAsync(Guid id)
        {
            var lesson = await _context.VideoLessons.FindAsync(id);
            if (lesson == null) throw new NotFoundException("Lesson not found.");

            _context.VideoLessons.Remove(lesson);
            await _context.SaveChangesAsync();
            return true;
        }

        // ── Resource Links ────────────────────────────────────────────────────────

        public async Task<bool> AddResourceLinkAsync(CreateResourceLinkDto request)
        {
            var module = await _context.CourseModules.FindAsync(request.ModuleId);
            if (module == null) throw new NotFoundException("Module not found.");

            if (!IsWebUrl(request.Url))
                throw new ApiException("Resource URL must use HTTP or HTTPS.", 400);

            var resource = new ResourceLink
            {
                ModuleId = request.ModuleId,
                Title = request.Title,
                Url = request.Url,
                Type = request.Type,
                CreatedAt = DateTime.UtcNow
            };

            _context.ResourceLinks.Add(resource);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ReorderModulesAsync(ReorderModulesDto request)
        {
            var modules = await _context.CourseModules
                .Where(m => m.CourseId == request.CourseId)
                .ToListAsync();

            if (request.ModuleIds.Count != modules.Count ||
                !request.ModuleIds.ToHashSet().SetEquals(modules.Select(m => m.Id)))
                throw new ApiException("Provide every module of this course exactly once.", 400);

            for (int i = 0; i < request.ModuleIds.Count; i++)
            {
                var id = request.ModuleIds[i];
                var module = modules.FirstOrDefault(m => m.Id == id);
                if (module != null)
                {
                    module.Order = i + 1;
                    module.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ReorderLessonsAsync(ReorderLessonsDto request)
        {
            var lessons = await _context.VideoLessons
                .Where(l => l.ModuleId == request.ModuleId)
                .ToListAsync();

            if (request.LessonIds.Count != lessons.Count ||
                !request.LessonIds.ToHashSet().SetEquals(lessons.Select(l => l.Id)))
                throw new ApiException("Provide every lesson of this module exactly once.", 400);

            for (int i = 0; i < request.LessonIds.Count; i++)
            {
                var id = request.LessonIds[i];
                var lesson = lessons.FirstOrDefault(l => l.Id == id);
                if (lesson != null)
                {
                    lesson.Order = i + 1;
                    lesson.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> UpdateResourceLinkAsync(Guid id, UpdateResourceLinkDto request)
        {
            var resource = await _context.ResourceLinks.FindAsync(id);
            if (resource == null) throw new NotFoundException("Resource link not found.");

            if (request.Title != null) resource.Title = request.Title;
            if (request.Url != null)
            {
                if (!IsWebUrl(request.Url))
                    throw new ApiException("Resource URL must use HTTP or HTTPS.", 400);
                resource.Url = request.Url;
            }
            if (request.Type != null) resource.Type = request.Type;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> DeleteResourceLinkAsync(Guid id)
        {
            var resource = await _context.ResourceLinks.FindAsync(id);
            if (resource == null) throw new NotFoundException("Resource link not found.");

            _context.ResourceLinks.Remove(resource);
            await _context.SaveChangesAsync();
            return true;
        }

        private static bool IsWebUrl(string? value) =>
            Uri.TryCreate(value, UriKind.Absolute, out var uri) &&
            (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);

        // ── Helpers ───────────────────────────────────────────────────────────────

        private static ModuleResponseDto MapModuleToDto(CourseModule m) => new()
        {
            Id = m.Id,
            CourseId = m.CourseId,
            Title = m.Title,
            Description = m.Description,
            Order = m.Order,
            IsPublished = m.IsPublished,
            CreatedAt = m.CreatedAt,
            UpdatedAt = m.UpdatedAt,
            VideoLessons = m.VideoLessons.OrderBy(v => v.Order).Select(v => new DTOs.Module.VideoLessonSummaryDto
            {
                Id = v.Id,
                Title = v.Title,
                VideoUrl = v.VideoUrl,
                Order = v.Order,
                DurationInSeconds = v.DurationInSeconds,
                IsPublished = v.IsPublished
            }).ToList(),
            ResourceLinks = m.ResourceLinks.Select(r => new DTOs.Module.ResourceLinkDto
            {
                Id = r.Id,
                Title = r.Title,
                Url = r.Url,
                Type = r.Type
            }).ToList()
        };

        private static LessonResponseDto MapLessonToDto(VideoLesson v) => new()
        {
            Id = v.Id,
            ModuleId = v.ModuleId,
            Title = v.Title,
            VideoUrl = v.VideoUrl,
            DurationInSeconds = v.DurationInSeconds,
            Order = v.Order,
            IsPublished = v.IsPublished,
            CreatedAt = v.CreatedAt,
            UpdatedAt = v.UpdatedAt
        };
    }
}
