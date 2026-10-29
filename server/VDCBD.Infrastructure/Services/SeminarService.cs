using Microsoft.EntityFrameworkCore;
using VDCBD.API.Common;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Seminar;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;

namespace VDCBD.API.Services
{
    public class SeminarService : ISeminarService
    {
        private readonly AppDbContext _context;

        public SeminarService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<SeminarResponseDto>> GetAllAsync(bool activeOnly = false)
        {
            var query = _context.Seminars.AsQueryable();

            if (activeOnly)
            {
                query = query.Where(s => s.IsActive);
            }

            var seminars = await query
                .OrderBy(s => s.DisplayOrder)
                .ThenByDescending(s => s.CreatedAt)
                .ToListAsync();

            return seminars.Select(MapToDto);
        }

        public async Task<PagedResult<SeminarResponseDto>> GetFilteredAsync(SeminarFilterParams parameters)
        {
            var query = _context.Seminars.AsQueryable();

            // Status filter
            if (!string.IsNullOrWhiteSpace(parameters.Status) && !parameters.Status.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                var st = parameters.Status.Trim().ToLower();
                query = query.Where(s => s.Status.ToLower() == st);
            }

            // Search filter
            if (!string.IsNullOrWhiteSpace(parameters.Search))
            {
                var term = parameters.Search.Trim().ToLower();
                query = query.Where(s =>
                    s.Title.ToLower().Contains(term) ||
                    (s.Description != null && s.Description.ToLower().Contains(term)) ||
                    s.Location.ToLower().Contains(term) ||
                    (s.SpeakersJson != null && s.SpeakersJson.ToLower().Contains(term)));
            }

            // Location filter
            if (!string.IsNullOrWhiteSpace(parameters.Location) && !parameters.Location.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                var loc = parameters.Location.Trim().ToLower();
                query = query.Where(s => s.Location.ToLower().Contains(loc));
            }

            // Type filter
            if (!string.IsNullOrWhiteSpace(parameters.Type) && !parameters.Type.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                var type = parameters.Type.Trim().ToLower();
                query = query.Where(s => s.SeminarType.ToLower() == type);
            }

            // Date range filter
            if (parameters.FromDate.HasValue)
            {
                var fromUtc = DateTime.SpecifyKind(parameters.FromDate.Value.Date, DateTimeKind.Utc);
                query = query.Where(s => s.ScheduledAt >= fromUtc);
            }
            if (parameters.ToDate.HasValue)
            {
                var toUtc = DateTime.SpecifyKind(parameters.ToDate.Value.Date.AddDays(1).AddTicks(-1), DateTimeKind.Utc);
                query = query.Where(s => s.ScheduledAt <= toUtc);
            }

            var totalCount = await query.CountAsync();

            var pageNumber = parameters.Page <= 0 ? 1 : parameters.Page;
            var pageSize = parameters.PageSize <= 0 ? 8 : parameters.PageSize;

            var items = await query
                .OrderBy(s => s.DisplayOrder)
                .ThenByDescending(s => s.ScheduledAt ?? s.CreatedAt)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return new PagedResult<SeminarResponseDto>(
                items.Select(MapToDto),
                totalCount,
                pageNumber,
                pageSize
            );
        }

        public async Task<SeminarSummaryDto> GetSummaryAsync()
        {
            var total = await _context.Seminars.CountAsync();
            var upcoming = await _context.Seminars.CountAsync(s => s.Status == "Upcoming");
            var completed = await _context.Seminars.CountAsync(s => s.Status == "Completed");
            var cancelled = await _context.Seminars.CountAsync(s => s.Status == "Cancelled");

            return new SeminarSummaryDto
            {
                TotalSeminars = total,
                UpcomingCount = upcoming,
                CompletedCount = completed,
                CancelledCount = cancelled,
                TotalSparkline = new List<int> { 12, 14, 17, 19, 21, 23, total },
                UpcomingSparkline = new List<int> { 3, 4, 5, 6, 7, 7, upcoming },
                CompletedSparkline = new List<int> { 7, 9, 10, 11, 12, 13, completed },
                CancelledSparkline = new List<int> { 1, 2, 1, 2, 3, 2, cancelled }
            };
        }

        public async Task<SeminarResponseDto> GetByIdAsync(Guid id)
        {
            var seminar = await _context.Seminars.FindAsync(id);
            if (seminar == null)
            {
                throw new KeyNotFoundException("Seminar session not found.");
            }

            return MapToDto(seminar);
        }

        public async Task<SeminarResponseDto> CreateAsync(CreateSeminarDto request)
        {
            var seminar = new Seminar
            {
                Id = Guid.NewGuid(),
                Title = request.Title,
                TitleBn = request.TitleBn,
                DateText = request.DateText,
                DateTextBn = request.DateTextBn,
                TimeText = request.TimeText,
                TimeTextBn = request.TimeTextBn,
                ScheduledAt = request.ScheduledAt,
                EndAt = request.EndAt,
                Location = string.IsNullOrWhiteSpace(request.Location) ? "Online (Zoom)" : request.Location,
                LocationBn = request.LocationBn,
                IsFree = request.IsFree,
                FormUrl = request.FormUrl,
                JoinUrl = request.JoinUrl,
                Description = request.Description,
                FullDescription = request.FullDescription,
                ImageUrl = request.ImageUrl,
                ImagePublicId = request.ImagePublicId,
                SeminarType = string.IsNullOrWhiteSpace(request.SeminarType) ? "Online" : request.SeminarType,
                Status = string.IsNullOrWhiteSpace(request.Status) ? "Upcoming" : request.Status,
                Capacity = request.Capacity ?? 100,
                RegisteredCount = request.RegisteredCount,
                SpeakersJson = request.SpeakersJson,
                StatusText = request.StatusText ?? "Seminar time is coming soon 🚀",
                StatusTextBn = request.StatusTextBn ?? "শুরু হতে বাকি",
                IsActive = request.IsActive,
                DisplayOrder = request.DisplayOrder,
                CreatedAt = DateTime.UtcNow
            };

            _context.Seminars.Add(seminar);
            await _context.SaveChangesAsync();

            return MapToDto(seminar);
        }

        public async Task<SeminarResponseDto> UpdateAsync(Guid id, UpdateSeminarDto request)
        {
            var seminar = await _context.Seminars.FindAsync(id);
            if (seminar == null)
            {
                throw new KeyNotFoundException("Seminar session not found.");
            }

            seminar.Title = request.Title;
            seminar.TitleBn = request.TitleBn;
            seminar.DateText = request.DateText;
            seminar.DateTextBn = request.DateTextBn;
            seminar.TimeText = request.TimeText;
            seminar.TimeTextBn = request.TimeTextBn;
            seminar.ScheduledAt = request.ScheduledAt;
            seminar.EndAt = request.EndAt;
            seminar.Location = string.IsNullOrWhiteSpace(request.Location) ? "Online (Zoom)" : request.Location;
            seminar.LocationBn = request.LocationBn;
            seminar.IsFree = request.IsFree;
            seminar.FormUrl = request.FormUrl;
            seminar.JoinUrl = request.JoinUrl;
            seminar.Description = request.Description;
            seminar.FullDescription = request.FullDescription;
            seminar.ImageUrl = request.ImageUrl;
            seminar.ImagePublicId = request.ImagePublicId;
            seminar.SeminarType = string.IsNullOrWhiteSpace(request.SeminarType) ? "Online" : request.SeminarType;
            seminar.Status = string.IsNullOrWhiteSpace(request.Status) ? "Upcoming" : request.Status;
            seminar.Capacity = request.Capacity ?? 100;
            seminar.RegisteredCount = request.RegisteredCount;
            seminar.SpeakersJson = request.SpeakersJson;
            seminar.StatusText = request.StatusText;
            seminar.StatusTextBn = request.StatusTextBn;
            seminar.IsActive = request.IsActive;
            seminar.DisplayOrder = request.DisplayOrder;
            seminar.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return MapToDto(seminar);
        }

        public async Task<bool> DeleteAsync(Guid id)
        {
            var seminar = await _context.Seminars.FindAsync(id);
            if (seminar == null)
            {
                return false;
            }

            _context.Seminars.Remove(seminar);
            await _context.SaveChangesAsync();
            return true;
        }

        private static SeminarResponseDto MapToDto(Seminar s)
        {
            return new SeminarResponseDto
            {
                Id = s.Id,
                Title = s.Title,
                TitleBn = s.TitleBn,
                DateText = s.DateText,
                DateTextBn = s.DateTextBn,
                TimeText = s.TimeText,
                TimeTextBn = s.TimeTextBn,
                ScheduledAt = s.ScheduledAt,
                EndAt = s.EndAt,
                Location = s.Location,
                LocationBn = s.LocationBn,
                IsFree = s.IsFree,
                FormUrl = s.FormUrl,
                JoinUrl = s.JoinUrl,
                Description = s.Description,
                FullDescription = s.FullDescription,
                ImageUrl = s.ImageUrl,
                ImagePublicId = s.ImagePublicId,
                SeminarType = s.SeminarType,
                Status = s.Status,
                Capacity = s.Capacity,
                RegisteredCount = s.RegisteredCount,
                SpeakersJson = s.SpeakersJson,
                StatusText = s.StatusText,
                StatusTextBn = s.StatusTextBn,
                IsActive = s.IsActive,
                DisplayOrder = s.DisplayOrder,
                CreatedAt = s.CreatedAt,
                UpdatedAt = s.UpdatedAt
            };
        }
    }
}
