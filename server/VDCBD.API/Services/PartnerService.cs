using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Partner;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using Microsoft.EntityFrameworkCore;

namespace VDCBD.API.Services
{
    public class PartnerService : IPartnerService
    {
        private readonly AppDbContext _context;

        public PartnerService(AppDbContext context)
        {
            _context = context;
        }

        private static PartnerResponseDto MapToDto(Partner p) => new()
        {
            Id = p.Id,
            Name = p.Name,
            NameBn = p.NameBn,
            RoleOrSector = p.RoleOrSector,
            RoleOrSectorBn = p.RoleOrSectorBn,
            Category = p.Category,
            ImageUrl = p.ImageUrl,
            ImagePublicId = p.ImagePublicId,
            Department = p.Department,
            DepartmentBn = p.DepartmentBn,
            Specialty = p.Specialty,
            SpecialtyBn = p.SpecialtyBn,
            LinkedinUrl = p.LinkedinUrl,
            Email = p.Email,
            Level = p.Level,
            DisplayOrder = p.DisplayOrder,
            IsActive = p.IsActive,
            CreatedAt = p.CreatedAt,
            UpdatedAt = p.UpdatedAt
        };

        public async Task<IEnumerable<PartnerResponseDto>> GetAllAsync(string? category = null, bool activeOnly = true)
        {
            var query = _context.Partners.AsQueryable();

            if (activeOnly)
                query = query.Where(p => p.IsActive);

            if (!string.IsNullOrWhiteSpace(category))
                query = query.Where(p => p.Category.ToLower() == category.ToLower());

            var partners = await query
                .OrderBy(p => p.DisplayOrder)
                .ThenBy(p => p.CreatedAt)
                .ToListAsync();

            return partners.Select(MapToDto);
        }

        public async Task<PartnerResponseDto> GetByIdAsync(Guid id)
        {
            var partner = await _context.Partners.FindAsync(id)
                ?? throw new NotFoundException("Partner not found.");
            return MapToDto(partner);
        }

        public async Task<PartnerResponseDto> CreateAsync(CreatePartnerDto request)
        {
            var partner = new Partner
            {
                Name = request.Name,
                NameBn = request.NameBn,
                RoleOrSector = request.RoleOrSector,
                RoleOrSectorBn = request.RoleOrSectorBn,
                Category = string.IsNullOrWhiteSpace(request.Category) ? "Team" : request.Category,
                ImageUrl = request.ImageUrl,
                ImagePublicId = request.ImagePublicId,
                Department = request.Department,
                DepartmentBn = request.DepartmentBn,
                Specialty = request.Specialty,
                SpecialtyBn = request.SpecialtyBn,
                LinkedinUrl = request.LinkedinUrl,
                Email = request.Email,
                Level = request.Level,
                DisplayOrder = request.DisplayOrder,
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow
            };

            _context.Partners.Add(partner);
            await _context.SaveChangesAsync();

            return MapToDto(partner);
        }

        public async Task<PartnerResponseDto> UpdateAsync(Guid id, UpdatePartnerDto request)
        {
            var partner = await _context.Partners.FindAsync(id)
                ?? throw new NotFoundException("Partner not found.");

            partner.Name = request.Name;
            partner.NameBn = request.NameBn;
            partner.RoleOrSector = request.RoleOrSector;
            partner.RoleOrSectorBn = request.RoleOrSectorBn;
            partner.Category = string.IsNullOrWhiteSpace(request.Category) ? partner.Category : request.Category;
            partner.ImageUrl = request.ImageUrl;
            partner.ImagePublicId = request.ImagePublicId;
            partner.Department = request.Department;
            partner.DepartmentBn = request.DepartmentBn;
            partner.Specialty = request.Specialty;
            partner.SpecialtyBn = request.SpecialtyBn;
            partner.LinkedinUrl = request.LinkedinUrl;
            partner.Email = request.Email;
            partner.Level = request.Level;
            partner.DisplayOrder = request.DisplayOrder;
            partner.IsActive = request.IsActive;
            partner.UpdatedAt = DateTime.UtcNow;

            _context.Partners.Update(partner);
            await _context.SaveChangesAsync();

            return MapToDto(partner);
        }

        public async Task<bool> DeleteAsync(Guid id)
        {
            var partner = await _context.Partners.FindAsync(id);
            if (partner == null) return false;

            _context.Partners.Remove(partner);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
