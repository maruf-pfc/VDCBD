using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VDCBD.API.Common;
using VDCBD.API.DTOs.Dashboard;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Controllers
{
    [Route("api/admin/dashboard")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class AdminDashboardController : ControllerBase
    {
        private readonly IDashboardService _dashboardService;

        public AdminDashboardController(IDashboardService dashboardService)
        {
            _dashboardService = dashboardService;
        }

        [HttpGet("summary")]
        public async Task<ActionResult<ApiResponse<AdminDashboardSummaryDto>>> GetSummary([FromQuery] bool refresh = false)
        {
            if (refresh)
            {
                _dashboardService.InvalidateSummaryCache();
            }
            var summary = await _dashboardService.GetSummaryAsync();
            return Ok(ApiResponse<AdminDashboardSummaryDto>.SuccessResponse(summary, "Dashboard summary retrieved successfully."));
        }

        [HttpGet("analytics/registrations")]
        public async Task<ActionResult<ApiResponse<List<RegistrationAnalyticsDto>>>> GetRegistrationAnalytics([FromQuery] int days = 30)
        {
            var analytics = await _dashboardService.GetRegistrationAnalyticsAsync(days);
            return Ok(ApiResponse<List<RegistrationAnalyticsDto>>.SuccessResponse(analytics, "Registration analytics retrieved successfully."));
        }

        [HttpGet("analytics/enrollments")]
        public async Task<ActionResult<ApiResponse<List<RegistrationAnalyticsDto>>>> GetEnrollmentAnalytics([FromQuery] int days = 30)
        {
            var analytics = await _dashboardService.GetEnrollmentAnalyticsAsync(days);
            return Ok(ApiResponse<List<RegistrationAnalyticsDto>>.SuccessResponse(analytics, "Enrollment analytics retrieved successfully."));
        }

        [HttpGet("analytics/visitors")]
        public ActionResult<ApiResponse<object>> GetVisitorAnalytics([FromQuery] int days = 30)
        {
            // Per project architecture requirements:
            // Do not invent visitor analytics. Return a transparent status so frontend can display
            // an honest, clean "Analytics not configured" state.
            var response = new
            {
                IsConfigured = false,
                Days = days,
                Message = "Website visitor analytics provider is not configured. Connect Google Analytics or Plausible."
            };

            return Ok(ApiResponse<object>.SuccessResponse(response, "Visitor analytics status retrieved."));
        }
    }
}
