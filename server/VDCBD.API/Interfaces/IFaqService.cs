using VDCBD.API.DTOs.Faq;

namespace VDCBD.API.Interfaces
{
    public interface IFaqService
    {
        Task<IEnumerable<FaqResponseDto>> GetAllAsync(bool publishedOnly = false);
        Task<FaqResponseDto> GetByIdAsync(Guid id);
        Task<FaqResponseDto> CreateAsync(CreateFaqDto request);
        Task<FaqResponseDto> UpdateAsync(Guid id, UpdateFaqDto request);
        Task<bool> DeleteAsync(Guid id);
    }
}
