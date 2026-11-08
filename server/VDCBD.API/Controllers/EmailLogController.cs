using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VDCBD.API.Common;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Email;

namespace VDCBD.API.Controllers
{
    [ApiController]
    [Route("api/admin/email-logs")]
    [Authorize(Roles = "Admin")]
    public class EmailLogController : ControllerBase
    {
        private readonly AppDbContext _context;

        public EmailLogController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<ApiResponse<PagedResult<EmailLogDto>>>> GetEmailLogs(
            [FromQuery] string? search = null,
            [FromQuery] string? status = null,
            [FromQuery] string? eventType = null,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 20)
        {
            if (pageNumber < 1) pageNumber = 1;
            if (pageSize < 1) pageSize = 10;
            if (pageSize > 100) pageSize = 100;

            var query = _context.EmailLogs.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(l =>
                    l.RecipientEmail.ToLower().Contains(term) ||
                    l.Subject.ToLower().Contains(term) ||
                    (l.ResendEmailId != null && l.ResendEmailId.ToLower().Contains(term)));
            }

            if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "all", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(l => l.DeliveryStatus.ToLower() == status.Trim().ToLower());
            }

            if (!string.IsNullOrWhiteSpace(eventType) && !string.Equals(eventType, "all", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(l => l.EventType.ToLower() == eventType.Trim().ToLower());
            }

            var totalCount = await query.CountAsync();
            var items = await query
                .OrderByDescending(l => l.CreatedAt)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(l => new EmailLogDto
                {
                    Id = l.Id,
                    RecipientEmail = l.RecipientEmail,
                    SenderEmail = l.SenderEmail,
                    Subject = l.Subject,
                    TemplateKey = l.TemplateKey,
                    EventType = l.EventType,
                    RelatedUserId = l.RelatedUserId,
                    RelatedPaymentId = l.RelatedPaymentId,
                    RelatedEnrollmentId = l.RelatedEnrollmentId,
                    RelatedInvoiceId = l.RelatedInvoiceId,
                    ResendEmailId = l.ResendEmailId,
                    DeliveryStatus = l.DeliveryStatus,
                    SentAt = l.SentAt,
                    DeliveredAt = l.DeliveredAt,
                    BouncedAt = l.BouncedAt,
                    FailedAt = l.FailedAt,
                    LastError = l.LastError,
                    CreatedAt = l.CreatedAt
                })
                .ToListAsync();

            var pagedResult = new PagedResult<EmailLogDto>(items, totalCount, pageNumber, pageSize);
            return Ok(ApiResponse<PagedResult<EmailLogDto>>.SuccessResponse(pagedResult, "Email logs retrieved successfully."));
        }

        [HttpGet("summary")]
        public async Task<ActionResult<ApiResponse<object>>> GetSummary()
        {
            var logs = await _context.EmailLogs
                .AsNoTracking()
                .GroupBy(l => l.DeliveryStatus)
                .Select(g => new { Status = g.Key, Count = g.Count() })
                .ToListAsync();

            var outboxPending = await _context.EmailOutboxes
                .AsNoTracking()
                .CountAsync(o => o.Status == Models.EmailOutboxStatus.Pending || o.Status == Models.EmailOutboxStatus.Processing);

            return Ok(ApiResponse<object>.SuccessResponse(new
            {
                DeliveryBreakdown = logs,
                QueuedOutboxCount = outboxPending,
                Timestamp = DateTime.UtcNow
            }, "Email delivery summary retrieved."));
        }
    }
}

