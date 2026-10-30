using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using VDCBD.API.Common;
using VDCBD.API.DTOs.User;

namespace VDCBD.API.Interfaces
{
    public interface IUserService
    {
        Task<UserSummaryDto> GetUserSummaryAsync();
        Task<PagedResult<UserDetailDto>> GetPagedUsersAsync(UserFilterParams filterParams);
        Task<IEnumerable<UserDetailDto>> GetAllUsersAsync();
        Task<UserDetailDto> GetUserProfileAsync(string userId);
        Task<UserDetailDto> CreateUserAsync(CreateUserDto dto);
        Task<UserDetailDto> UpdateUserAsync(string userId, UpdateUserDto dto);
        Task<bool> AdminResetPasswordAsync(string userId, string newPassword);
        Task<string> UploadProfilePictureAsync(string userId, IFormFile file);
        Task<bool> DeleteProfilePictureAsync(string userId);
        Task<bool> UpdateUserRoleAsync(string userId, string newRole);
        Task<bool> ToggleUserStatusAsync(string userId, bool isActive);
        Task<bool> BulkUpdateStatusAsync(BulkStatusDto dto);
        Task<bool> BulkDeleteUsersAsync(BulkDeleteDto dto);
        Task<bool> ManuallyEnrollUserAsync(string userId, Guid courseId);
        Task<bool> ManuallyUnenrollUserAsync(string userId, Guid courseId);
        Task<bool> DeleteUserAsync(string userId);
        Task<byte[]> ExportUsersCsvAsync(UserFilterParams filterParams);
    }
}
