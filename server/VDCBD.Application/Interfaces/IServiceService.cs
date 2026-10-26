using VDCBD.API.DTOs.Service;

namespace VDCBD.API.Interfaces
{
    public interface IServiceService
    {
        Task<IEnumerable<ServiceResponseDto>> GetAllAsync(bool publishedOnly = false);
        Task<ServiceResponseDto> GetByIdAsync(Guid id);
        Task<ServiceResponseDto> CreateAsync(CreateServiceDto request);
        Task<ServiceResponseDto> UpdateAsync(Guid id, UpdateServiceDto request);
        Task<bool> DeleteAsync(Guid id);
    }
}
