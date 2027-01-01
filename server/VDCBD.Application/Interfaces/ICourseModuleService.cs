using VDCBD.API.DTOs.Lesson;
using VDCBD.API.DTOs.Module;

namespace VDCBD.API.Interfaces
{
    public interface ICourseModuleService
    {
        Task<IEnumerable<ModuleResponseDto>> GetModulesByCourseAsync(Guid courseId, string? userId = null, bool isAdmin = false);
        Task<ModuleResponseDto> GetModuleByIdAsync(Guid id, string? userId = null, bool isAdmin = false);
        Task<ModuleResponseDto> CreateModuleAsync(CreateModuleDto request);
        Task<ModuleResponseDto> UpdateModuleAsync(Guid id, UpdateModuleDto request);
        Task<bool> DeleteModuleAsync(Guid id);
        Task<bool> ReorderModulesAsync(ReorderModulesDto request);

        Task<LessonResponseDto> AddLessonAsync(CreateLessonDto request);
        Task<LessonResponseDto> UpdateLessonAsync(Guid id, UpdateLessonDto request);
        Task<bool> DeleteLessonAsync(Guid id);
        Task<bool> ReorderLessonsAsync(ReorderLessonsDto request);

        Task<bool> AddResourceLinkAsync(CreateResourceLinkDto request);
        Task<bool> UpdateResourceLinkAsync(Guid id, UpdateResourceLinkDto request);
        Task<bool> DeleteResourceLinkAsync(Guid id);
    }
}
