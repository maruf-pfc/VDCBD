using System.Collections.Generic;
using System.Threading.Tasks;
using VDCBD.API.DTOs.Dashboard;

namespace VDCBD.API.Interfaces
{
    public interface IDashboardService
    {
        Task<AdminDashboardSummaryDto> GetSummaryAsync();
        Task<List<RegistrationAnalyticsDto>> GetRegistrationAnalyticsAsync(int days = 30);
        Task<List<RegistrationAnalyticsDto>> GetEnrollmentAnalyticsAsync(int days = 30);
        void InvalidateSummaryCache();
    }
}
