using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Faq;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using Microsoft.EntityFrameworkCore;

namespace VDCBD.API.Services
{
    public class FaqService : IFaqService
    {
        private readonly AppDbContext _context;

        public FaqService(AppDbContext context)
        {
            _context = context;
        }

        private static FaqResponseDto MapToDto(Faq f) => new()
        {
            Id = f.Id,
            Question = f.Question,
            Answer = f.Answer,
            IsPublished = f.IsPublished,
            DisplayOrder = f.DisplayOrder,
            CreatedAt = f.CreatedAt,
            UpdatedAt = f.UpdatedAt
        };

        public async Task<IEnumerable<FaqResponseDto>> GetAllAsync(bool publishedOnly = false)
        {
            var query = _context.Faqs.AsQueryable();

            if (publishedOnly)
                query = query.Where(f => f.IsPublished);

            var faqs = await query
                .OrderBy(f => f.DisplayOrder)
                .ThenByDescending(f => f.CreatedAt)
                .ToListAsync();

            return faqs.Select(MapToDto);
        }

        public async Task<FaqResponseDto> GetByIdAsync(Guid id)
        {
            var faq = await _context.Faqs.FindAsync(id)
                ?? throw new NotFoundException("FAQ not found.");
            return MapToDto(faq);
        }

        public async Task<FaqResponseDto> CreateAsync(CreateFaqDto request)
        {
            var faq = new Faq
            {
                Question = request.Question,
                Answer = request.Answer,
                IsPublished = request.IsPublished,
                DisplayOrder = request.DisplayOrder,
                CreatedAt = DateTime.UtcNow
            };

            _context.Faqs.Add(faq);
            await _context.SaveChangesAsync();

            return MapToDto(faq);
        }

        public async Task<FaqResponseDto> UpdateAsync(Guid id, UpdateFaqDto request)
        {
            var faq = await _context.Faqs.FindAsync(id)
                ?? throw new NotFoundException("FAQ not found.");

            faq.Question = request.Question;
            faq.Answer = request.Answer;
            faq.IsPublished = request.IsPublished;
            faq.DisplayOrder = request.DisplayOrder;
            faq.UpdatedAt = DateTime.UtcNow;

            _context.Faqs.Update(faq);
            await _context.SaveChangesAsync();

            return MapToDto(faq);
        }

        public async Task<bool> DeleteAsync(Guid id)
        {
            var faq = await _context.Faqs.FindAsync(id);
            if (faq == null) return false;

            _context.Faqs.Remove(faq);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
