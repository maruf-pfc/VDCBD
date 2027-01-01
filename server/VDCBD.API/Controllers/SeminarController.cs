using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VDCBD.API.Common;
using VDCBD.API.DTOs.Seminar;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SeminarController : ControllerBase
    {
        private readonly ISeminarService _seminarService;

        public SeminarController(ISeminarService seminarService)
        {
            _seminarService = seminarService;
        }

        /// <summary>GET /api/seminar?activeOnly=true</summary>
        [HttpGet]
        public async Task<ActionResult<ApiResponse<IEnumerable<SeminarResponseDto>>>> GetAll(
            [FromQuery] bool activeOnly = false)
        {
            if (User?.IsInRole("Admin") != true) activeOnly = true;
            var result = await _seminarService.GetAllAsync(activeOnly);
            return Ok(ApiResponse<IEnumerable<SeminarResponseDto>>.SuccessResponse(result));
        }

        /// <summary>GET /api/seminar/filter [Admin & Filtered]</summary>
        [Authorize(Roles = "Admin")]
        [HttpGet("filter")]
        public async Task<ActionResult<ApiResponse<PagedResult<SeminarResponseDto>>>> GetFiltered(
            [FromQuery] SeminarFilterParams parameters)
        {
            var result = await _seminarService.GetFilteredAsync(parameters);
            return Ok(ApiResponse<PagedResult<SeminarResponseDto>>.SuccessResponse(result));
        }

        /// <summary>GET /api/seminar/summary [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpGet("summary")]
        public async Task<ActionResult<ApiResponse<SeminarSummaryDto>>> GetSummary()
        {
            var result = await _seminarService.GetSummaryAsync();
            return Ok(ApiResponse<SeminarSummaryDto>.SuccessResponse(result));
        }

        /// <summary>GET /api/seminar/{id}</summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponse<SeminarResponseDto>>> GetById(Guid id)
        {
            var result = await _seminarService.GetByIdAsync(id);
            if (!result.IsActive && User?.IsInRole("Admin") != true)
                return NotFound();
            return Ok(ApiResponse<SeminarResponseDto>.SuccessResponse(result));
        }

        /// <summary>POST /api/seminar [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<ApiResponse<SeminarResponseDto>>> Create(
            [FromBody] CreateSeminarDto request)
        {
            var result = await _seminarService.CreateAsync(request);
            return CreatedAtAction(nameof(GetById), new { id = result.Id },
                ApiResponse<SeminarResponseDto>.SuccessResponse(result, "Seminar created successfully."));
        }

        /// <summary>PUT /api/seminar/{id} [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<ActionResult<ApiResponse<SeminarResponseDto>>> Update(
            Guid id, [FromBody] UpdateSeminarDto request)
        {
            var result = await _seminarService.UpdateAsync(id, request);
            return Ok(ApiResponse<SeminarResponseDto>.SuccessResponse(result, "Seminar updated successfully."));
        }

        /// <summary>DELETE /api/seminar/{id} [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<ActionResult<ApiResponse<bool>>> Delete(Guid id)
        {
            var result = await _seminarService.DeleteAsync(id);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Seminar deleted successfully."));
        }
    }
}
