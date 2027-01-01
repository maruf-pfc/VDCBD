using VDCBD.API.Common;
using VDCBD.API.DTOs.Partner;
using VDCBD.API.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PartnerController : ControllerBase
    {
        private readonly IPartnerService _partnerService;

        public PartnerController(IPartnerService partnerService)
        {
            _partnerService = partnerService;
        }

        /// <summary>GET /api/partner?category=Corporate&activeOnly=true</summary>
        [HttpGet]
        public async Task<ActionResult<ApiResponse<IEnumerable<PartnerResponseDto>>>> GetAll(
            [FromQuery] string? category = null,
            [FromQuery] bool activeOnly = true)
        {
            if (User?.IsInRole("Admin") != true) activeOnly = true;
            var result = await _partnerService.GetAllAsync(category, activeOnly);
            return Ok(ApiResponse<IEnumerable<PartnerResponseDto>>.SuccessResponse(result));
        }

        /// <summary>GET /api/partner/{id}</summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponse<PartnerResponseDto>>> GetById(Guid id)
        {
            var result = await _partnerService.GetByIdAsync(id);
            if (!result.IsActive && User?.IsInRole("Admin") != true)
                return NotFound();
            return Ok(ApiResponse<PartnerResponseDto>.SuccessResponse(result));
        }

        /// <summary>POST /api/partner  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<ApiResponse<PartnerResponseDto>>> Create(
            [FromBody] CreatePartnerDto request)
        {
            var result = await _partnerService.CreateAsync(request);
            return CreatedAtAction(nameof(GetById), new { id = result.Id },
                ApiResponse<PartnerResponseDto>.SuccessResponse(result, "Partner created successfully."));
        }

        /// <summary>PUT /api/partner/{id}  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<ActionResult<ApiResponse<PartnerResponseDto>>> Update(
            Guid id, [FromBody] UpdatePartnerDto request)
        {
            var result = await _partnerService.UpdateAsync(id, request);
            return Ok(ApiResponse<PartnerResponseDto>.SuccessResponse(result, "Partner updated successfully."));
        }

        /// <summary>DELETE /api/partner/{id}  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<ActionResult<ApiResponse<bool>>> Delete(Guid id)
        {
            var result = await _partnerService.DeleteAsync(id);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Partner deleted successfully."));
        }
    }
}
