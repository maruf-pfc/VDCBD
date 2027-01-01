using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using VDCBD.API.Common;
using VDCBD.API.DTOs.User;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class UserController : ControllerBase
    {
        private readonly IUserService _userService;

        public UserController(IUserService userService)
        {
            _userService = userService;
        }

        [HttpGet("me")]
        [Authorize]
        public async Task<ActionResult<ApiResponse<UserDetailDto>>> GetCurrentUserProfile()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(ApiResponse<UserDetailDto>.FailureResponse("User not authenticated."));

            var result = await _userService.GetUserProfileAsync(userId);
            return Ok(ApiResponse<UserDetailDto>.SuccessResponse(result));
        }

        [HttpPost("profile-picture")]
        [Authorize]
        public async Task<ActionResult<ApiResponse<string>>> UploadProfilePicture(IFormFile file)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(ApiResponse<string>.FailureResponse("User not authenticated."));

            var url = await _userService.UploadProfilePictureAsync(userId, file);
            return Ok(ApiResponse<string>.SuccessResponse(url, "Profile picture updated successfully."));
        }

        [HttpDelete("profile-picture")]
        [Authorize]
        public async Task<ActionResult<ApiResponse<bool>>> DeleteProfilePicture()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized(ApiResponse<bool>.FailureResponse("User not authenticated."));

            var result = await _userService.DeleteProfilePictureAsync(userId);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Profile picture removed successfully."));
        }

        [HttpGet("summary")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<UserSummaryDto>>> GetUserSummary()
        {
            var summary = await _userService.GetUserSummaryAsync();
            return Ok(ApiResponse<UserSummaryDto>.SuccessResponse(summary));
        }

        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllUsers([FromQuery] UserFilterParams filterParams)
        {
            var paged = await _userService.GetPagedUsersAsync(filterParams);
            return Ok(ApiResponse<PagedResult<UserDetailDto>>.SuccessResponse(paged));
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<UserDetailDto>>> GetUserById(string id)
        {
            var user = await _userService.GetUserProfileAsync(id);
            return Ok(ApiResponse<UserDetailDto>.SuccessResponse(user));
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<UserDetailDto>>> CreateUser([FromBody] CreateUserDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ApiResponse<UserDetailDto>.FailureResponse("Invalid user information provided."));

            var user = await _userService.CreateUserAsync(dto);
            return CreatedAtAction(nameof(GetUserById), new { id = user.Id }, ApiResponse<UserDetailDto>.SuccessResponse(user, "User created successfully."));
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<UserDetailDto>>> UpdateUser(string id, [FromBody] UpdateUserDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ApiResponse<UserDetailDto>.FailureResponse("Invalid update payload."));

            var user = await _userService.UpdateUserAsync(id, dto);
            return Ok(ApiResponse<UserDetailDto>.SuccessResponse(user, "User updated successfully."));
        }

        [HttpPost("{id}/reset-password")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<bool>>> AdminResetPassword(string id, [FromBody] AdminResetPasswordDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ApiResponse<bool>.FailureResponse("Password must be at least 6 characters."));

            var result = await _userService.AdminResetPasswordAsync(id, dto.NewPassword);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Password reset successfully. Active sessions revoked."));
        }

        [HttpPost("{id}/profile-picture")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<string>>> AdminUploadProfilePicture(string id, IFormFile file)
        {
            var url = await _userService.UploadProfilePictureAsync(id, file);
            return Ok(ApiResponse<string>.SuccessResponse(url, "Profile picture uploaded successfully."));
        }

        [HttpDelete("{id}/profile-picture")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<bool>>> AdminDeleteProfilePicture(string id)
        {
            var result = await _userService.DeleteProfilePictureAsync(id);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Profile picture removed successfully."));
        }

        [HttpPost("bulk-status")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<bool>>> BulkUpdateStatus([FromBody] BulkStatusDto dto)
        {
            var result = await _userService.BulkUpdateStatusAsync(dto);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Bulk status updated successfully."));
        }

        [HttpPost("bulk-delete")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ApiResponse<bool>>> BulkDeleteUsers([FromBody] BulkDeleteDto dto)
        {
            var result = await _userService.BulkDeleteUsersAsync(dto);
            return Ok(ApiResponse<bool>.SuccessResponse(result, "Users deleted successfully."));
        }

        [HttpGet("export")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ExportUsers([FromQuery] UserFilterParams filterParams)
        {
            var bytes = await _userService.ExportUsersCsvAsync(filterParams);
            var fileName = $"VDCBD_Users_{DateTime.UtcNow:yyyyMMdd_HHmmss}.csv";
            return File(bytes, "text/csv; charset=utf-8", fileName);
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
