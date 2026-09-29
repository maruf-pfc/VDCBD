using VDCBD.API.DTOs.Partner;

namespace VDCBD.API.Interfaces
{
    public interface IPartnerService
    {
        Task<IEnumerable<PartnerResponseDto>> GetAllAsync(string? category = null, bool activeOnly = true);
        Task<PartnerResponseDto> GetByIdAsync(Guid id);
        Task<PartnerResponseDto> CreateAsync(CreatePartnerDto request);
        Task<PartnerResponseDto> UpdateAsync(Guid id, UpdatePartnerDto request);
        Task<bool> DeleteAsync(Guid id);
    }
}
