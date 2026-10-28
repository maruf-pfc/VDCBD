using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Service;
using VDCBD.API.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace VDCBD.API.Services
{
    public class ServiceService : IServiceService
    {
        private readonly AppDbContext _context;

        public ServiceService(AppDbContext context)
        {
            _context = context;
        }

        private static List<string> SplitPipe(string? value)
            => string.IsNullOrWhiteSpace(value)
                ? []
                : [.. value.Split('|', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)];

        private static ServiceResponseDto MapToDto(Models.Service s) => new()
        {
            Id            = s.Id,
            Title         = s.Title,
            Subtitle      = s.Subtitle,
            Description   = s.Description,
            Features      = SplitPipe(s.Features),
            WorkflowSteps = SplitPipe(s.WorkflowSteps),
            IconName      = s.IconName,
            Category      = s.Category,
            LearnMoreUrl  = s.LearnMoreUrl,
            ImageUrl      = s.ImageUrl,
            IsPublished       = s.IsPublished,
            DisplayOrder      = s.DisplayOrder,
            CompletedProjects = s.CompletedProjects,
            CreatedAt         = s.CreatedAt,
            UpdatedAt         = s.UpdatedAt
        };

        public async Task<IEnumerable<ServiceResponseDto>> GetAllAsync(bool publishedOnly = false)
        {
            var query = _context.Services.AsQueryable();

            if (publishedOnly)
                query = query.Where(s => s.IsPublished);

            var services = await query
                .OrderBy(s => s.DisplayOrder)
                .ThenByDescending(s => s.CreatedAt)
                .ToListAsync();

            return services.Select(MapToDto);
        }

        public async Task<ServiceResponseDto> GetByIdAsync(Guid id)
        {
            var svc = await _context.Services.FindAsync(id)
                ?? throw new NotFoundException("Service not found.");
            return MapToDto(svc);
        }

        public async Task<ServiceResponseDto> CreateAsync(CreateServiceDto request)
        {
            var svc = new Models.Service
            {
                Title         = request.Title,
                Subtitle      = request.Subtitle,
                Description   = request.Description,
                Features      = request.Features,
                WorkflowSteps = request.WorkflowSteps,
                IconName      = request.IconName,
                Category      = request.Category,
                LearnMoreUrl  = request.LearnMoreUrl,
                ImageUrl      = request.ImageUrl,
                ImagePublicId = request.ImagePublicId,
                IsPublished       = request.IsPublished,
                DisplayOrder      = request.DisplayOrder,
                CompletedProjects = request.CompletedProjects,
                CreatedAt         = DateTime.UtcNow
            };

            _context.Services.Add(svc);
            await _context.SaveChangesAsync();
            return MapToDto(svc);
        }

        public async Task<ServiceResponseDto> UpdateAsync(Guid id, UpdateServiceDto request)
        {
            var svc = await _context.Services.FindAsync(id)
                ?? throw new NotFoundException("Service not found.");

            if (request.Title         != null) svc.Title         = request.Title;
            if (request.Subtitle      != null) svc.Subtitle      = request.Subtitle;
            if (request.Description   != null) svc.Description   = request.Description;
            if (request.Features      != null) svc.Features      = request.Features;
            if (request.WorkflowSteps != null) svc.WorkflowSteps = request.WorkflowSteps;
            if (request.IconName      != null) svc.IconName      = request.IconName;
            if (request.Category      != null) svc.Category      = request.Category;
            if (request.LearnMoreUrl  != null) svc.LearnMoreUrl  = request.LearnMoreUrl;
            if (request.ImageUrl      != null) svc.ImageUrl      = request.ImageUrl;
            if (request.ImagePublicId != null) svc.ImagePublicId = request.ImagePublicId;
            if (request.IsPublished.HasValue)      svc.IsPublished       = request.IsPublished.Value;
            if (request.DisplayOrder.HasValue)     svc.DisplayOrder      = request.DisplayOrder.Value;
            if (request.CompletedProjects != null) svc.CompletedProjects = request.CompletedProjects;

            svc.UpdatedAt = DateTime.UtcNow;
            _context.Services.Update(svc);
            await _context.SaveChangesAsync();
            return MapToDto(svc);
        }

        public async Task<bool> DeleteAsync(Guid id)
        {
            var svc = await _context.Services.FindAsync(id)
                ?? throw new NotFoundException("Service not found.");
            _context.Services.Remove(svc);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
