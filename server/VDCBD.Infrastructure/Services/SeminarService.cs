using Microsoft.EntityFrameworkCore;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Seminar;
using VDCBD.API.Helpers;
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
                Location = string.IsNullOrWhiteSpace(request.Location) ? "ONLINE" : request.Location,
                LocationBn = request.LocationBn,
                IsFree = request.IsFree,
                FormUrl = request.FormUrl,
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
            seminar.Location = string.IsNullOrWhiteSpace(request.Location) ? "ONLINE" : request.Location;
            seminar.LocationBn = request.LocationBn;
            seminar.IsFree = request.IsFree;
            seminar.FormUrl = request.FormUrl;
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
                Location = s.Location,
                LocationBn = s.LocationBn,
                IsFree = s.IsFree,
                FormUrl = s.FormUrl,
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
