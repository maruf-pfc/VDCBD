using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using VDCBD.API.Common;
using VDCBD.API.DTOs.User;
using VDCBD.API.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class UserController : ControllerBase
    {
        private readonly IUserService _userService;

        public UserController(IUserService userService)
        {
            _userService = userService;
        }

        [HttpGet("me")]
        public async Task<ActionResult<ApiResponse<UserDetailDto>>> GetCurrentUserProfile()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(ApiResponse<UserDetailDto>.FailureResponse("User not authenticated."));

            var result = await _userService.GetUserProfileAsync(userId);
            return Ok(ApiResponse<UserDetailDto>.SuccessResponse(result));
        }

        [HttpPost("profile-picture")]
        public async Task<ActionResult<ApiResponse<string>>> UploadProfilePicture(IFormFile file)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(ApiResponse<string>.FailureResponse("User not authenticated."));

            var url = await _userService.UploadProfilePictureAsync(userId, file);
            return Ok(ApiResponse<string>.SuccessResponse(url, "Profile picture updated successfully."));
        }

        [HttpDelete("profile-picture")]
        public async Task<ActionResult<ApiResponse<bool>>> DeleteProfilePicture()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(ApiResponse<bool>.FailureResponse("User not authenticated."));

            var result = await _userService.DeleteProfilePictureAsync(userId);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Profile picture removed successfully."));
        }

        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllUsers([FromQuery] int? page = null, [FromQuery] int? pageSize = null)
        {
            if (page.HasValue)
            {
                var pagination = new PaginationParams { PageNumber = page.Value, PageSize = pageSize ?? 20 };
                var paged = await _userService.GetPagedUsersAsync(pagination);
                return Ok(ApiResponse<PagedResult<UserDetailDto>>.SuccessResponse(paged));
            }

            var result = await _userService.GetAllUsersAsync();
            return Ok(ApiResponse<IEnumerable<UserDetailDto>>.SuccessResponse(result));
        }

        [HttpPut("{id}/role")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<bool>>> UpdateUserRole(string id, [FromBody] UpdateRoleDto dto)
        {
            var result = await _userService.UpdateUserRoleAsync(id, dto.Role);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "User role updated successfully."));
        }

        [HttpPatch("{id}/status")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<bool>>> ToggleUserStatus(string id, [FromBody] UpdateStatusDto dto)
        {
            var result = await _userService.ToggleUserStatusAsync(id, dto.IsActive);
            return Ok(ApiResponse<bool>.SuccessResponse(result, $"User status updated to {(dto.IsActive ? "Active" : "Inactive")}."));
        }

        [HttpPost("{id}/enroll")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<bool>>> ManuallyEnroll(string id, [FromBody] ManualEnrollDto dto)
        {
            var result = await _userService.ManuallyEnrollUserAsync(id, dto.CourseId);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "User enrolled manually successfully."));
        }

        [HttpPost("{id}/unenroll")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<bool>>> ManuallyUnenroll(string id, [FromBody] ManualEnrollDto dto)
        {
            var result = await _userService.ManuallyUnenrollUserAsync(id, dto.CourseId);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "User unenrolled manually successfully."));
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<bool>>> DeleteUser(string id)
        {
            var result = await _userService.DeleteUserAsync(id);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "User deleted successfully."));
        }
    }
}
