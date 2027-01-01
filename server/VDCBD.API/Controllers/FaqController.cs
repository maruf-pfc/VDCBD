using VDCBD.API.Common;
using VDCBD.API.DTOs.Faq;
using VDCBD.API.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class FaqController : ControllerBase
    {
        private readonly IFaqService _faqService;

        public FaqController(IFaqService faqService)
        {
            _faqService = faqService;
        }

        /// <summary>GET /api/faq?publishedOnly=true</summary>
        [HttpGet]
        public async Task<ActionResult<ApiResponse<IEnumerable<FaqResponseDto>>>> GetAll(
            [FromQuery] bool publishedOnly = false)
        {
            if (User?.IsInRole("Admin") != true) publishedOnly = true;
            var result = await _faqService.GetAllAsync(publishedOnly);
            return Ok(ApiResponse<IEnumerable<FaqResponseDto>>.SuccessResponse(result));
        }

        /// <summary>GET /api/faq/{id}</summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponse<FaqResponseDto>>> GetById(Guid id)
        {
            var result = await _faqService.GetByIdAsync(id);
            if (!result.IsPublished && User?.IsInRole("Admin") != true)
                return NotFound();
            return Ok(ApiResponse<FaqResponseDto>.SuccessResponse(result));
        }

        /// <summary>POST /api/faq  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<ApiResponse<FaqResponseDto>>> Create(
            [FromBody] CreateFaqDto request)
        {
            var result = await _faqService.CreateAsync(request);
            return CreatedAtAction(nameof(GetById), new { id = result.Id },
                ApiResponse<FaqResponseDto>.SuccessResponse(result, "FAQ created successfully."));
        }

        /// <summary>PUT /api/faq/{id}  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<ActionResult<ApiResponse<FaqResponseDto>>> Update(
            Guid id, [FromBody] UpdateFaqDto request)
        {
            var result = await _faqService.UpdateAsync(id, request);
            return Ok(ApiResponse<FaqResponseDto>.SuccessResponse(result, "FAQ updated successfully."));
        }

        /// <summary>DELETE /api/faq/{id}  [Admin]</summary>
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<ActionResult<ApiResponse<bool>>> Delete(Guid id)
        {
            var result = await _faqService.DeleteAsync(id);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "FAQ deleted successfully."));
        }
    }
}
