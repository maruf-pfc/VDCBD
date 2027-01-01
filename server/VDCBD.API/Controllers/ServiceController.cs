using VDCBD.API.Common;
using VDCBD.API.DTOs.Service;
using VDCBD.API.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ServiceController : ControllerBase
    {
        private readonly IServiceService _svc;

        public ServiceController(IServiceService svc)
        {
            _svc = svc;
        }

        /// <summary>GET /api/service?publishedOnly=true</summary>
        [HttpGet]
        public async Task<ActionResult<ApiResponse<IEnumerable<ServiceResponseDto>>>> GetAll(
            [FromQuery] bool publishedOnly = false)
        {
            if (User?.IsInRole("Admin") != true) publishedOnly = true;
            var result = await _svc.GetAllAsync(publishedOnly);
            return Ok(ApiResponse<IEnumerable<ServiceResponseDto>>.SuccessResponse(result));
        }

        /// <summary>GET /api/service/{id}</summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponse<ServiceResponseDto>>> GetById(Guid id)
        {
            var result = await _svc.GetByIdAsync(id);
            if (!result.IsPublished && User?.IsInRole("Admin") != true)
                return NotFound();
            return Ok(ApiResponse<ServiceResponseDto>.SuccessResponse(result));
        }

        /// <summary>POST /api/service  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<ApiResponse<ServiceResponseDto>>> Create(
            [FromBody] CreateServiceDto request)
        {
            var result = await _svc.CreateAsync(request);
            return CreatedAtAction(nameof(GetById), new { id = result.Id },
                ApiResponse<ServiceResponseDto>.SuccessResponse(result, "Service created successfully."));
        }

        /// <summary>PUT /api/service/{id}  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<ActionResult<ApiResponse<ServiceResponseDto>>> Update(
            Guid id, [FromBody] UpdateServiceDto request)
        {
            var result = await _svc.UpdateAsync(id, request);
            return Ok(ApiResponse<ServiceResponseDto>.SuccessResponse(result, "Service updated successfully."));
        }

        /// <summary>DELETE /api/service/{id}  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<ActionResult<ApiResponse<bool>>> Delete(Guid id)
        {
            var result = await _svc.DeleteAsync(id);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Service deleted successfully."));
        }
    }
}
