using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using VDCBD.API.Common;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.User;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;

namespace VDCBD.API.Services
{
    public class UserService : IUserService
    {
        private static readonly HashSet<string> AllowedRoles = new(StringComparer.Ordinal)
        {
            "Admin", "Instructor", "Student", "User"
        };

        private readonly AppDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly IFileUploadService _fileUploadService;

        public UserService(
            AppDbContext context,
            UserManager<ApplicationUser> userManager,
            RoleManager<IdentityRole> roleManager,
            IFileUploadService fileUploadService)
        {
            _context = context;
            _userManager = userManager;
            _roleManager = roleManager;
            _fileUploadService = fileUploadService;
        }

        public async Task<UserSummaryDto> GetUserSummaryAsync()
        {
            var now = DateTime.UtcNow;
            var thirtyDaysAgo = now.AddDays(-30);
            var sixtyDaysAgo = now.AddDays(-60);

            var totalUsers = await _context.Users.CountAsync();
            var studentCount = await _context.Users.CountAsync(u => u.Role == "Student");
            var instructorCount = await _context.Users.CountAsync(u => u.Role == "Instructor");
            var adminCount = await _context.Users.CountAsync(u => u.Role == "Admin");

            var recentCount = await _context.Users.CountAsync(u => u.CreatedAt >= thirtyDaysAgo);
            var prevPeriodCount = await _context.Users.CountAsync(u => u.CreatedAt >= sixtyDaysAgo && u.CreatedAt < thirtyDaysAgo);

            double growthRate = 0;
            if (prevPeriodCount > 0)
            {
                growthRate = Math.Round(((double)(recentCount - prevPeriodCount) / prevPeriodCount) * 100, 1);
            }
            else if (recentCount > 0)
            {
                growthRate = 100.0;
            }

            return new UserSummaryDto
            {
                TotalUsers = totalUsers,
                StudentCount = studentCount,
                InstructorCount = instructorCount,
                AdminCount = adminCount,
                GrowthRateMonth = growthRate
            };
        }

        public Task<PagedResult<UserDetailDto>> GetPagedUsersAsync(UserFilterParams filterParams)
            => GetPagedUsersInternalAsync(filterParams, maxPageSize: 100);

        private async Task<PagedResult<UserDetailDto>> GetPagedUsersInternalAsync(UserFilterParams filterParams, int maxPageSize)
        {
            var query = _context.Users.AsNoTracking().AsQueryable();

            // Search filter
            if (!string.IsNullOrWhiteSpace(filterParams.Search))
            {
                var term = filterParams.Search.Trim().ToLower();
                query = query.Where(u =>
                    (u.FullName != null && u.FullName.ToLower().Contains(term)) ||
                    (u.Email != null && u.Email.ToLower().Contains(term)) ||
                    (u.PhoneNumber != null && u.PhoneNumber.Contains(term)) ||
                    u.Id.ToLower().Contains(term));
            }

            // Role filter
            if (!string.IsNullOrWhiteSpace(filterParams.Role) &&
                !filterParams.Role.Equals("All Roles", StringComparison.OrdinalIgnoreCase) &&
                !filterParams.Role.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                var role = filterParams.Role.Trim();
                query = query.Where(u => u.Role.ToLower() == role.ToLower());
            }

            // Status filter
            if (!string.IsNullOrWhiteSpace(filterParams.Status) &&
                !filterParams.Status.Equals("All Status", StringComparison.OrdinalIgnoreCase) &&
                !filterParams.Status.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                if (filterParams.Status.Equals("Active", StringComparison.OrdinalIgnoreCase))
                {
                    query = query.Where(u => u.IsActive);
                }
                else if (filterParams.Status.Equals("Inactive", StringComparison.OrdinalIgnoreCase))
                {
                    query = query.Where(u => !u.IsActive);
                }
            }

            // Date range filter
            if (filterParams.StartDate.HasValue)
            {
                var startUtc = DateTime.SpecifyKind(filterParams.StartDate.Value.Date, DateTimeKind.Utc);
                query = query.Where(u => u.CreatedAt >= startUtc);
            }
            if (filterParams.EndDate.HasValue)
            {
                var endUtc = DateTime.SpecifyKind(filterParams.EndDate.Value.Date.AddDays(1).AddTicks(-1), DateTimeKind.Utc);
                query = query.Where(u => u.CreatedAt <= endUtc);
            }

            // Sorting
            query = (filterParams.SortBy?.ToLower()) switch
            {
                "oldest" => query.OrderBy(u => u.CreatedAt),
                "name_asc" => query.OrderBy(u => u.FullName),
                "name_desc" => query.OrderByDescending(u => u.FullName),
                _ => query.OrderByDescending(u => u.CreatedAt)
            };

            var totalCount = await query.CountAsync();
            var pageNumber = Math.Max(1, filterParams.PageNumber);
            var pageSize = Math.Clamp(filterParams.PageSize, 1, maxPageSize);

            var users = await query
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var userIds = users.Select(u => u.Id).ToList();

            // Load enrollments for these users
            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .Where(e => userIds.Contains(e.UserId))
                .Include(e => e.Course)
                .ToListAsync();

            var enrollmentsByUserId = enrollments
                .GroupBy(e => e.UserId)
                .ToDictionary(g => g.Key, g => g.ToList());

            // Build stable UserCodes based on global registration sequence
            // To be lightweight and fast, we map by index within page or timestamp hash
            var items = users.Select((user, index) =>
            {
                enrollmentsByUserId.TryGetValue(user.Id, out var userEnrollments);
                var enrollmentDtos = (userEnrollments ?? new List<Enrollment>())
                    .Select(e => new UserEnrollmentDto
                    {
                        CourseId = e.CourseId,
                        CourseTitle = e.Course?.Title ?? "Unknown Course",
                        ThumbnailUrl = e.Course?.ThumbnailUrl,
                        InstructorName = e.Course?.InstructorName,
                        Price = e.Course?.Price ?? 0,
                        EnrolledAt = e.EnrolledAt,
                        IsActive = e.IsActive
                    }).ToList();

                var userCodeNumber = Math.Abs(user.Id.GetHashCode()) % 900 + 100;
                var userCode = $"#USR-{userCodeNumber:D3}";

                return new UserDetailDto
                {
                    Id = user.Id,
                    Email = user.Email ?? string.Empty,
                    FullName = user.FullName,
                    PhoneNumber = user.PhoneNumber,
                    Role = user.Role,
                    ProfilePictureUrl = user.ProfilePictureUrl,
                    IsActive = user.IsActive,
                    EmailConfirmed = user.EmailConfirmed,
                    CreatedAt = user.CreatedAt,
                    UpdatedAt = user.UpdatedAt,
                    UserCode = userCode,
                    EnrolledCourses = enrollmentDtos
                };
            }).ToList();

            return new PagedResult<UserDetailDto>(items, totalCount, pageNumber, pageSize);
        }

        public async Task<IEnumerable<UserDetailDto>> GetAllUsersAsync()
        {
            var paged = await GetPagedUsersAsync(new UserFilterParams { PageNumber = 1, PageSize = 1000 });
            return paged.Items;
        }

        public async Task<UserDetailDto> GetUserProfileAsync(string userId)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.UserId == userId)
                .Include(e => e.Course)
                .OrderByDescending(e => e.EnrolledAt)
                .ToListAsync();

            var courseIds = enrollments.Select(e => e.CourseId).Distinct().ToList();

            // Fetch course lessons count for progress calculation
            var courseLessonCounts = await _context.VideoLessons
                .AsNoTracking()
                .Where(l => l.Module != null && courseIds.Contains(l.Module.CourseId))
                .GroupBy(l => l.Module!.CourseId)
                .Select(g => new { CourseId = g.Key, TotalLessons = g.Count() })
                .ToDictionaryAsync(x => x.CourseId, x => x.TotalLessons);

            // Fetch completed lessons count for this user
            var completedLessonCounts = await _context.LessonProgresses
                .AsNoTracking()
                .Where(p => p.UserId == userId && p.IsCompleted && p.Lesson != null && p.Lesson.Module != null)
                .GroupBy(p => p.Lesson!.Module!.CourseId)
                .Select(g => new { CourseId = g.Key, CompletedCount = g.Count() })
                .ToDictionaryAsync(x => x.CourseId, x => x.CompletedCount);

            // Fetch certificates
            var certificates = await _context.Certificates
                .AsNoTracking()
                .Where(c => c.UserId == userId)
                .ToDictionaryAsync(c => c.CourseId, c => c);

            var enrollmentDtos = enrollments.Select(e =>
            {
                courseLessonCounts.TryGetValue(e.CourseId, out var totalLessons);
                completedLessonCounts.TryGetValue(e.CourseId, out var completedLessons);
                certificates.TryGetValue(e.CourseId, out var cert);

                var progressPct = totalLessons > 0 ? (int)Math.Round((double)completedLessons / totalLessons * 100) : 0;

                return new UserEnrollmentDto
                {
                    CourseId = e.CourseId,
                    CourseTitle = e.Course?.Title ?? "Unknown Course",
                    ThumbnailUrl = e.Course?.ThumbnailUrl,
                    InstructorName = e.Course?.InstructorName,
                    Price = e.Course?.Price ?? 0,
                    EnrolledAt = e.EnrolledAt,
                    CompletedLessonsCount = completedLessons,
                    TotalLessonsCount = totalLessons,
                    ProgressPercentage = progressPct,
                    CertificateNumber = cert?.CertificateNumber,
                    CertificateUrl = cert?.CertificateUrl,
                    IsActive = e.IsActive
                };
            }).ToList();

            // Build chronological activity history
            var activities = new List<UserActivityDto>();

            // 1. Account created
            activities.Add(new UserActivityDto
            {
                Id = $"act-created-{user.Id}",
                Type = "registration",
                Title = "Account Registered",
                Description = $"Account created with {user.Role} role.",
                Timestamp = user.CreatedAt,
                Icon = "user-add"
            });

            // 2. Enrollments
            foreach (var e in enrollments)
            {
                activities.Add(new UserActivityDto
                {
                    Id = $"act-enroll-{e.Id}",
                    Type = "enrollment",
                    Title = "Course Enrolled",
                    Description = $"Enrolled in {e.Course?.Title ?? "a course"}",
                    Timestamp = e.EnrolledAt,
                    Icon = "book-open"
                });
            }

            // 3. Payments
            var payments = await _context.Payments
                .AsNoTracking()
                .Where(p => p.UserId == userId)
                .OrderByDescending(p => p.CreatedAt)
                .ToListAsync();

            foreach (var p in payments)
            {
                activities.Add(new UserActivityDto
                {
                    Id = $"act-pay-{p.Id}",
                    Type = "payment",
                    Title = "Payment Record",
                    Description = $"{p.PaymentMethod ?? "Online"} payment of ৳{p.Amount} ({p.Status}) - TxID: {p.TransactionId}",
                    Timestamp = p.CreatedAt,
                    Icon = "bank-card"
                });
            }

            // 4. Certificates
            foreach (var c in certificates.Values)
            {
                activities.Add(new UserActivityDto
                {
                    Id = $"act-cert-{c.Id}",
                    Type = "certificate",
                    Title = "Certificate Issued",
                    Description = $"Certificate #{c.CertificateNumber} issued.",
                    Timestamp = c.IssuedAt,
                    Icon = "award"
                });
            }

            // 5. Profile Update
            if (user.UpdatedAt.HasValue)
            {
                activities.Add(new UserActivityDto
                {
                    Id = $"act-update-{user.Id}",
                    Type = "update",
                    Title = "Profile Updated",
                    Description = "Account profile details were updated.",
                    Timestamp = user.UpdatedAt.Value,
                    Icon = "edit"
                });
            }

            var sortedActivities = activities.OrderByDescending(a => a.Timestamp).ToList();
            var userCodeNumber = Math.Abs(user.Id.GetHashCode()) % 900 + 100;
            var userCode = $"#USR-{userCodeNumber:D3}";

            return new UserDetailDto
            {
                Id = user.Id,
                Email = user.Email ?? string.Empty,
                FullName = user.FullName,
                PhoneNumber = user.PhoneNumber,
                Role = user.Role,
                ProfilePictureUrl = user.ProfilePictureUrl,
                IsActive = user.IsActive,
                EmailConfirmed = user.EmailConfirmed,
                CreatedAt = user.CreatedAt,
                UpdatedAt = user.UpdatedAt,
                UserCode = userCode,
                EnrolledCourses = enrollmentDtos,
                Activities = sortedActivities
            };
        }

        public async Task<UserDetailDto> CreateUserAsync(CreateUserDto dto)
        {
            var existingUser = await _userManager.FindByEmailAsync(dto.Email);
            if (existingUser != null)
                throw new ApiException("A user with this email address already exists.", 400);

            var user = new ApplicationUser
            {
                UserName = dto.Email,
                Email = dto.Email,
                FullName = dto.FullName.Trim(),
                PhoneNumber = dto.PhoneNumber?.Trim(),
                Role = dto.Role,
                IsActive = dto.IsActive,
                EmailConfirmed = true,
                ProfilePictureUrl = dto.ProfilePictureUrl,
                CreatedAt = DateTime.UtcNow
            };

            var createResult = await _userManager.CreateAsync(user, dto.Password);
            if (!createResult.Succeeded)
            {
                var errors = string.Join("; ", createResult.Errors.Select(e => e.Description));
                throw new ApiException($"Failed to create user: {errors}", 400);
            }

            if (!await _roleManager.RoleExistsAsync(dto.Role))
            {
                await _roleManager.CreateAsync(new IdentityRole(dto.Role));
            }
            await _userManager.AddToRoleAsync(user, dto.Role);

            return await GetUserProfileAsync(user.Id);
        }

        public async Task<UserDetailDto> UpdateUserAsync(string userId, UpdateUserDto dto)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            user.FullName = dto.FullName.Trim();
            user.PhoneNumber = dto.PhoneNumber?.Trim();
            user.IsActive = dto.IsActive;
            if (!string.IsNullOrEmpty(dto.ProfilePictureUrl))
            {
                user.ProfilePictureUrl = dto.ProfilePictureUrl;
            }
            user.UpdatedAt = DateTime.UtcNow;

            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                throw new ApiException($"Failed to update user profile: {errors}", 400);
            }

            if (!string.IsNullOrEmpty(dto.Role) && dto.Role != user.Role)
            {
                await UpdateUserRoleAsync(userId, dto.Role);
            }

            return await GetUserProfileAsync(userId);
        }

        public async Task<bool> AdminResetPasswordAsync(string userId, string newPassword)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            var token = await _userManager.GeneratePasswordResetTokenAsync(user);
            var result = await _userManager.ResetPasswordAsync(user, token, newPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                throw new ApiException($"Failed to reset password: {errors}", 400);
            }

            // Invalidate refresh tokens
            var tokens = await _context.RefreshTokens.Where(rt => rt.UserId == userId).ToListAsync();
            _context.RefreshTokens.RemoveRange(tokens);
            await _context.SaveChangesAsync();

            return true;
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
            user.UpdatedAt = DateTime.UtcNow;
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
            user.UpdatedAt = DateTime.UtcNow;
            var result = await _userManager.UpdateAsync(user);
            return result.Succeeded;
        }

        public async Task<bool> UpdateUserRoleAsync(string userId, string newRole)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            if (!AllowedRoles.Contains(newRole))
                throw new ApiException("Invalid role. Allowed roles: Admin, Instructor, Student, User.", 400);

            var isCurrentlyAdmin = await _userManager.IsInRoleAsync(user, "Admin");
            // Avoid demoting the last Admin
            if (isCurrentlyAdmin && newRole != "Admin")
            {
                var admins = await _userManager.GetUsersInRoleAsync("Admin");
                if (admins.Count <= 1)
                {
                    throw new ApiException("Cannot demote the last remaining Administrator.", 400);
                }
            }

            if (!await _roleManager.RoleExistsAsync(newRole))
            {
                await _roleManager.CreateAsync(new IdentityRole(newRole));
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
            user.UpdatedAt = DateTime.UtcNow;
            await _userManager.UpdateAsync(user);
            await _userManager.UpdateSecurityStampAsync(user);

            // Revoke existing refresh tokens so the new role takes effect immediately
            var existingTokens = await _context.RefreshTokens.Where(rt => rt.UserId == userId).ToListAsync();
            _context.RefreshTokens.RemoveRange(existingTokens);
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> ToggleUserStatusAsync(string userId, bool isActive)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            // Prevent self-deactivation of the last Admin
            if (await _userManager.IsInRoleAsync(user, "Admin") && !isActive)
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
            user.UpdatedAt = DateTime.UtcNow;
            var result = await _userManager.UpdateAsync(user);

            if (!isActive)
            {
                await _userManager.UpdateSecurityStampAsync(user);
                // Invalidate tokens for deactivated user
                var tokens = await _context.RefreshTokens.Where(rt => rt.UserId == userId).ToListAsync();
                _context.RefreshTokens.RemoveRange(tokens);
                await _context.SaveChangesAsync();
            }

            return result.Succeeded;
        }

        public async Task<bool> BulkUpdateStatusAsync(BulkStatusDto dto)
        {
            if (dto.UserIds == null || dto.UserIds.Count == 0)
                return false;

            var users = await _context.Users.Where(u => dto.UserIds.Contains(u.Id)).ToListAsync();
            var targetedIds = users.Select(u => u.Id).ToHashSet();
            var remainingActiveAdmins = dto.IsActive
                ? 0
                : await _context.Users.CountAsync(u => u.Role == "Admin" && u.IsActive && !targetedIds.Contains(u.Id));
            var revokedIds = new List<string>();

            foreach (var user in users)
            {
                if (!dto.IsActive && user.Role == "Admin" && user.IsActive && remainingActiveAdmins <= 0)
                    continue; // keep at least one active administrator

                user.IsActive = dto.IsActive;
                user.UpdatedAt = DateTime.UtcNow;
                if (!dto.IsActive)
                {
                    await _userManager.UpdateSecurityStampAsync(user);
                    revokedIds.Add(user.Id);
                }
            }

            if (revokedIds.Count > 0)
            {
                var tokens = await _context.RefreshTokens.Where(rt => revokedIds.Contains(rt.UserId)).ToListAsync();
                _context.RefreshTokens.RemoveRange(tokens);
            }

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> BulkDeleteUsersAsync(BulkDeleteDto dto)
        {
            if (dto.UserIds == null || dto.UserIds.Count == 0)
                return false;

            var safeIds = new List<string>();
            foreach (var id in dto.UserIds)
            {
                var user = await _userManager.FindByIdAsync(id);
                if (user == null) continue;

                if (user.Role == "Admin")
                {
                    var admins = await _userManager.GetUsersInRoleAsync("Admin");
                    if (admins.Count <= 1) continue; // Skip last admin
                }
                safeIds.Add(id);
            }

            if (safeIds.Count == 0) return false;

            var enrollments = _context.Enrollments.Where(e => safeIds.Contains(e.UserId));
            _context.Enrollments.RemoveRange(enrollments);

            var payments = _context.Payments.Where(p => safeIds.Contains(p.UserId));
            _context.Payments.RemoveRange(payments);

            var progress = _context.LessonProgresses.Where(p => safeIds.Contains(p.UserId));
            _context.LessonProgresses.RemoveRange(progress);

            var certificates = _context.Certificates.Where(c => safeIds.Contains(c.UserId));
            _context.Certificates.RemoveRange(certificates);

            var refreshTokens = _context.RefreshTokens.Where(rt => safeIds.Contains(rt.UserId));
            _context.RefreshTokens.RemoveRange(refreshTokens);

            var targetUsers = await _context.Users.Where(u => safeIds.Contains(u.Id)).ToListAsync();
            _context.Users.RemoveRange(targetUsers);

            await _context.SaveChangesAsync();
            return true;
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
            if (user.Role == "User")
            {
                await UpdateUserRoleAsync(userId, "Student");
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

            return true;
        }

        public async Task<bool> DeleteUserAsync(string userId)
        {
            return await BulkDeleteUsersAsync(new BulkDeleteDto { UserIds = new List<string> { userId } });
        }

        public async Task<byte[]> ExportUsersCsvAsync(UserFilterParams filterParams)
        {
            // Fetch all users matching filters up to 10000 records
            filterParams.PageNumber = 1;
            filterParams.PageSize = 10000;
            var result = await GetPagedUsersInternalAsync(filterParams, maxPageSize: 10000);

            var sb = new StringBuilder();
            // UTF-8 BOM for Excel compatibility
            sb.AppendLine("User ID,User Code,Full Name,Email,Phone Number,Role,Status,Joined At");

            foreach (var u in result.Items)
            {
                var csvLine = string.Format(
                    CultureInfo.InvariantCulture,
                    "\"{0}\",\"{1}\",\"{2}\",\"{3}\",\"{4}\",\"{5}\",\"{6}\",\"{7}\"",
                    EscapeCsv(u.Id),
                    EscapeCsv(u.UserCode),
                    EscapeCsv(u.FullName),
                    EscapeCsv(u.Email),
                    EscapeCsv(u.PhoneNumber ?? "—"),
                    EscapeCsv(u.Role),
                    u.IsActive ? "Active" : "Inactive",
                    u.CreatedAt.ToString("MMM dd, yyyy hh:mm tt", CultureInfo.InvariantCulture)
                );
                sb.AppendLine(csvLine);
            }

            var preamble = Encoding.UTF8.GetPreamble();
            var contentBytes = Encoding.UTF8.GetBytes(sb.ToString());
            var finalBytes = new byte[preamble.Length + contentBytes.Length];
            Buffer.BlockCopy(preamble, 0, finalBytes, 0, preamble.Length);
            Buffer.BlockCopy(contentBytes, 0, finalBytes, preamble.Length, contentBytes.Length);

            return finalBytes;
        }

        private static string EscapeCsv(string? field)
        {
            if (string.IsNullOrEmpty(field)) return string.Empty;
            var safe = field;
            if (safe[0] is '=' or '+' or '-' or '@' or '\t' or '\r')
                safe = "'" + safe;
            return safe.Replace("\"", "\"\"");
        }
    }
}
