using VDCBD.API.Common;
using VDCBD.API.DTOs.Seminar;

namespace VDCBD.API.Interfaces
{
    public interface ISeminarService
    {
        Task<IEnumerable<SeminarResponseDto>> GetAllAsync(bool activeOnly = false);
        Task<PagedResult<SeminarResponseDto>> GetFilteredAsync(SeminarFilterParams parameters);
        Task<SeminarSummaryDto> GetSummaryAsync();
        Task<SeminarResponseDto> GetByIdAsync(Guid id);
        Task<SeminarResponseDto> CreateAsync(CreateSeminarDto request);
        Task<SeminarResponseDto> UpdateAsync(Guid id, UpdateSeminarDto request);
        Task<bool> DeleteAsync(Guid id);
    }
}
