using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.Models
{
    public class EmailLog
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        [MaxLength(256)]
        public string RecipientEmail { get; set; } = string.Empty;

        [Required]
        [MaxLength(256)]
        public string SenderEmail { get; set; } = string.Empty;

        [Required]
        [MaxLength(300)]
        public string Subject { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string TemplateKey { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string EventType { get; set; } = string.Empty;

        [MaxLength(128)]
        public string? RelatedUserId { get; set; }

        public Guid? RelatedPaymentId { get; set; }

        public Guid? RelatedEnrollmentId { get; set; }

        public Guid? RelatedInvoiceId { get; set; }

        [MaxLength(100)]
        public string? ResendEmailId { get; set; }

        /// <summary>
        /// Delivery status tracked from Resend: Queued, Sent, Delivered, DeliveryDelayed, Bounced, Complained, Failed
        /// </summary>
        [Required]
        [MaxLength(50)]
        public string DeliveryStatus { get; set; } = "Queued";

        public DateTime? SentAt { get; set; }

        public DateTime? DeliveredAt { get; set; }

        public DateTime? BouncedAt { get; set; }

        public DateTime? FailedAt { get; set; }

        public string? LastError { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }
    }
}

