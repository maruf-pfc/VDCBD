using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace VDCBD.API.Models
{
    public enum EmailOutboxStatus
    {
        Pending = 0,
        Processing = 1,
        Sent = 2,
        Failed = 3
    }

    public class EmailOutbox
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        [MaxLength(100)]
        public string EventType { get; set; } = string.Empty;

        [Required]
        [MaxLength(256)]
        public string RecipientEmail { get; set; } = string.Empty;

        [MaxLength(200)]
        public string? RecipientName { get; set; }

        [Required]
        [MaxLength(256)]
        public string SenderEmail { get; set; } = string.Empty;

        [MaxLength(200)]
        public string? SenderName { get; set; }

        [Required]
        [MaxLength(300)]
        public string Subject { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string TemplateKey { get; set; } = string.Empty;

        [Required]
        [Column(TypeName = "jsonb")]
        public string PayloadJson { get; set; } = "{}";

        public EmailOutboxStatus Status { get; set; } = EmailOutboxStatus.Pending;

        public int AttemptCount { get; set; } = 0;

        public DateTime? NextAttemptAt { get; set; }

        [MaxLength(100)]
        public string? ResendEmailId { get; set; }

        [Required]
        [MaxLength(150)]
        public string IdempotencyKey { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }

        public string? LastError { get; set; }

        [MaxLength(128)]
        public string? RelatedUserId { get; set; }

        public Guid? RelatedPaymentId { get; set; }

        public Guid? RelatedEnrollmentId { get; set; }

        public Guid? RelatedInvoiceId { get; set; }
    }
}

