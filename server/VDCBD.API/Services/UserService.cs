using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.User;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace VDCBD.API.Services
{
    public class UserService : IUserService
    {
        private readonly AppDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly IFileUploadService _fileUploadService;

        public UserService(AppDbContext context, UserManager<ApplicationUser> userManager, IFileUploadService fileUploadService)
        {
            _context = context;
            _userManager = userManager;
            _fileUploadService = fileUploadService;
        }

        public async Task<IEnumerable<UserDetailDto>> GetAllUsersAsync()
        {
            var users = await _context.Users
                .AsNoTracking()
                .OrderByDescending(u => u.CreatedAt)
                .ToListAsync();

            // Load all user-role assignments in a single query instead of N+1 calls
            var userRoles = await _context.UserRoles
                .Join(_context.Roles,
                    ur => ur.RoleId,
                    r => r.Id,
                    (ur, r) => new { ur.UserId, RoleName = r.Name })
                .ToListAsync();

            var rolesByUserId = userRoles
                .GroupBy(ur => ur.UserId)
                .ToDictionary(g => g.Key, g => g.Select(ur => ur.RoleName).ToList());

            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .Include(e => e.Course)
                .ToListAsync();

            var enrollmentsByUserId = enrollments
                .GroupBy(e => e.UserId)
                .ToDictionary(g => g.Key, g => g.ToList());

            var result = users.Select(user =>
            {
                rolesByUserId.TryGetValue(user.Id, out var roles);
                var role = roles?.FirstOrDefault() ?? user.Role;

                enrollmentsByUserId.TryGetValue(user.Id, out var userEnrollments);
                var enrollmentDtos = (userEnrollments ?? [])
                    .Select(e => new UserEnrollmentDto
                    {
                        CourseId = e.CourseId,
                        CourseTitle = e.Course?.Title ?? "Unknown Course",
                        EnrolledAt = e.EnrolledAt
                    }).ToList();

                return new UserDetailDto
                {
                    Id = user.Id,
                    Email = user.Email ?? string.Empty,
                    FullName = user.FullName,
                    Role = role,
                    ProfilePictureUrl = user.ProfilePictureUrl,
                    IsActive = user.IsActive,
                    CreatedAt = user.CreatedAt,
                    EnrolledCourses = enrollmentDtos
                };
            });

            return result;
        }

        public async Task<VDCBD.API.Common.PagedResult<UserDetailDto>> GetPagedUsersAsync(VDCBD.API.Common.PaginationParams pagination)
        {
            var baseQuery = _context.Users.AsNoTracking();
            var totalCount = await baseQuery.CountAsync();

            var users = await baseQuery
                .OrderByDescending(u => u.CreatedAt)
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .ToListAsync();

            var userIds = users.Select(u => u.Id).ToList();

            var userRoles = await _context.UserRoles
                .Where(ur => userIds.Contains(ur.UserId))
                .Join(_context.Roles,
                    ur => ur.RoleId,
                    r => r.Id,
                    (ur, r) => new { ur.UserId, RoleName = r.Name })
                .ToListAsync();

            var rolesByUserId = userRoles
                .GroupBy(ur => ur.UserId)
                .ToDictionary(g => g.Key, g => g.Select(ur => ur.RoleName).ToList());

            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .Where(e => userIds.Contains(e.UserId))
                .Include(e => e.Course)
                .ToListAsync();

            var enrollmentsByUserId = enrollments
                .GroupBy(e => e.UserId)
                .ToDictionary(g => g.Key, g => g.ToList());

            var items = users.Select(user =>
            {
                rolesByUserId.TryGetValue(user.Id, out var roles);
                var role = roles?.FirstOrDefault() ?? user.Role;

                enrollmentsByUserId.TryGetValue(user.Id, out var userEnrollments);
                var enrollmentDtos = (userEnrollments ?? [])
                    .Select(e => new UserEnrollmentDto
                    {
                        CourseId = e.CourseId,
                        CourseTitle = e.Course?.Title ?? "Unknown Course",
                        EnrolledAt = e.EnrolledAt
                    }).ToList();

                return new UserDetailDto
                {
                    Id = user.Id,
                    Email = user.Email ?? string.Empty,
                    FullName = user.FullName,
                    Role = role,
                    ProfilePictureUrl = user.ProfilePictureUrl,
                    IsActive = user.IsActive,
                    CreatedAt = user.CreatedAt,
                    EnrolledCourses = enrollmentDtos
                };
            }).ToList();

            return new VDCBD.API.Common.PagedResult<UserDetailDto>(items, totalCount, pagination.PageNumber, pagination.PageSize);
        }

        public async Task<UserDetailDto> GetUserProfileAsync(string userId)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            var roles = await _userManager.GetRolesAsync(user);
            var role = roles.FirstOrDefault() ?? user.Role;

            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.UserId == userId && e.IsActive)
                .Include(e => e.Course)
                .ToListAsync();

            return new UserDetailDto
            {
                Id = user.Id,
                Email = user.Email ?? string.Empty,
                FullName = user.FullName,
                Role = role,
                ProfilePictureUrl = user.ProfilePictureUrl,
                IsActive = user.IsActive,
                CreatedAt = user.CreatedAt,
                EnrolledCourses = enrollments.Select(e => new UserEnrollmentDto
                {
                    CourseId = e.CourseId,
                    CourseTitle = e.Course?.Title ?? "Unknown Course",
                    EnrolledAt = e.EnrolledAt
                }).ToList()
            };
        }

        public async Task<string> UploadProfilePictureAsync(string userId, IFormFile file)
        {
            if (file == null || file.Length == 0)
                throw new ApiException("No image file provided.", 400);

            if (!file.ContentType.StartsWith("image/"))
                throw new ApiException("Only image files (JPG, PNG, WEBP) are allowed.", 400);

            if (file.Length > 5 * 1024 * 1024)
                throw new ApiException("Image file size must not exceed 5MB.", 400);

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            var uploadResult = await _fileUploadService.UploadFileAsync(file, "vdcbd/profiles");

            user.ProfilePictureUrl = uploadResult.Url;
            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                throw new ApiException($"Failed to update profile picture: {errors}", 500);
            }

            return uploadResult.Url;
        }

        public async Task<bool> DeleteProfilePictureAsync(string userId)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            user.ProfilePictureUrl = null;
            var result = await _userManager.UpdateAsync(user);
            return result.Succeeded;
        }

        public async Task<bool> UpdateUserRoleAsync(string userId, string newRole)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            // Avoid demoting the last Admin
            if (user.Role == "Admin" && newRole != "Admin")
            {
                var admins = await _userManager.GetUsersInRoleAsync("Admin");
                if (admins.Count <= 1)
                {
                    throw new ApiException("Cannot demote the last remaining Administrator.", 400);
                }
            }

            // Remove current roles
            var currentRoles = await _userManager.GetRolesAsync(user);
            await _userManager.RemoveFromRolesAsync(user, currentRoles);

            // Add new role
            var result = await _userManager.AddToRoleAsync(user, newRole);
            if (!result.Succeeded)
            {
                var errors = string.Join(", ", result.Errors.Select(e => e.Description));
                throw new ApiException($"Failed to update role: {errors}", 400);
            }

            user.Role = newRole;
            await _userManager.UpdateAsync(user);

            return true;
        }

        public async Task<bool> ToggleUserStatusAsync(string userId, bool isActive)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            // Prevent self-deactivation of Admin
            if (user.Role == "Admin" && !isActive)
            {
                var activeAdmins = (await _userManager.GetUsersInRoleAsync("Admin"))
                    .Where(u => u.IsActive)
                    .ToList();

                if (activeAdmins.Count <= 1 && activeAdmins.Any(a => a.Id == userId))
                {
                    throw new ApiException("Cannot deactivate the last active Administrator.", 400);
                }
            }

            user.IsActive = isActive;
            var result = await _userManager.UpdateAsync(user);
            return result.Succeeded;
        }

        public async Task<bool> ManuallyEnrollUserAsync(string userId, Guid courseId)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            var course = await _context.Courses.FindAsync(courseId);
            if (course == null)
                throw new NotFoundException("Course not found.");

            var existingEnrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e => e.UserId == userId && e.CourseId == courseId);

            if (existingEnrollment != null)
            {
                if (existingEnrollment.IsActive)
                    throw new ApiException("User is already actively enrolled in this course.", 400);
                
                existingEnrollment.IsActive = true;
                existingEnrollment.EnrolledAt = DateTime.UtcNow;
            }
            else
            {
                var enrollment = new Enrollment
                {
                    Id = Guid.NewGuid(),
                    UserId = userId,
                    CourseId = courseId,
                    EnrolledAt = DateTime.UtcNow,
                    IsActive = true
                };
                _context.Enrollments.Add(enrollment);
            }

            // Upgrade role to Student if they are currently just a "User"
            var roles = await _userManager.GetRolesAsync(user);
            if (roles.Contains("User") && !roles.Contains("Student") && !roles.Contains("Admin"))
            {
                user.Role = "Student";
                await _userManager.UpdateAsync(user);
                await _userManager.RemoveFromRoleAsync(user, "User");
                await _userManager.AddToRoleAsync(user, "Student");
            }

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ManuallyUnenrollUserAsync(string userId, Guid courseId)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            var enrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e => e.UserId == userId && e.CourseId == courseId);

            if (enrollment == null)
                throw new NotFoundException("Enrollment record not found.");

            _context.Enrollments.Remove(enrollment);
            await _context.SaveChangesAsync();

            // Optional: If user has no more enrollments, we can demote them from Student to User
            var hasOtherEnrollments = await _context.Enrollments
                .AnyAsync(e => e.UserId == userId && e.IsActive);

            if (!hasOtherEnrollments)
            {
                var roles = await _userManager.GetRolesAsync(user);
                if (roles.Contains("Student") && !roles.Contains("Admin"))
                {
                    user.Role = "User";
                    await _userManager.UpdateAsync(user);
                    await _userManager.RemoveFromRoleAsync(user, "Student");
                    await _userManager.AddToRoleAsync(user, "User");
                }
            }

            return true;
        }

        public async Task<bool> DeleteUserAsync(string userId)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            // Prevent deleting the last admin
            if (user.Role == "Admin")
            {
                var admins = await _userManager.GetUsersInRoleAsync("Admin");
                if (admins.Count <= 1)
                    throw new ApiException("Cannot delete the last remaining Administrator.", 400);
            }

            // Remove related data
            var enrollments = _context.Enrollments.Where(e => e.UserId == userId);
            _context.Enrollments.RemoveRange(enrollments);

            var payments = _context.Payments.Where(p => p.UserId == userId);
            _context.Payments.RemoveRange(payments);

            var progress = _context.LessonProgresses.Where(p => p.UserId == userId);
            _context.LessonProgresses.RemoveRange(progress);

            var certificates = _context.Certificates.Where(c => c.UserId == userId);
            _context.Certificates.RemoveRange(certificates);

            await _context.SaveChangesAsync();

            var result = await _userManager.DeleteAsync(user);
            return result.Succeeded;
        }
    }
}
