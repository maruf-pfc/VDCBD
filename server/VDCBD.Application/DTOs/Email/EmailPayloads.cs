namespace VDCBD.API.DTOs.Email
{
    public class EmailVerificationPayload
    {
        public string RecipientName { get; set; } = string.Empty;
        public string VerificationUrl { get; set; } = string.Empty;
        public int ExpirationHours { get; set; } = 24;
    }

    public class PasswordResetPayload
    {
        public string RecipientName { get; set; } = string.Empty;
        public string ResetUrl { get; set; } = string.Empty;
        public int ExpirationHours { get; set; } = 2;
    }

    public class LoginNotificationPayload
    {
        public string RecipientName { get; set; } = string.Empty;
        public DateTime LoginTimeUtc { get; set; } = DateTime.UtcNow;
        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string SecuritySettingsUrl { get; set; } = string.Empty;
    }

    public class NewAccountPayload
    {
        public string RecipientName { get; set; } = string.Empty;
        public string AccountEmail { get; set; } = string.Empty;
        public string LoginUrl { get; set; } = string.Empty;
        public bool IsEmailVerified { get; set; }
        public string? VerificationUrl { get; set; }
    }

    public class PaymentConfirmationPayload
    {
        public string CustomerName { get; set; } = string.Empty;
        public string CourseTitle { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "BDT";
        public string TransactionId { get; set; } = string.Empty;
        public string PaymentMethod { get; set; } = string.Empty;
        public DateTime PaymentDateUtc { get; set; } = DateTime.UtcNow;
        public string? ReceiptDownloadUrl { get; set; }
        public string DashboardUrl { get; set; } = string.Empty;
    }

    public class InvoiceDeliveryPayload
    {
        public string CustomerName { get; set; } = string.Empty;
        public string CustomerEmail { get; set; } = string.Empty;
        public string InvoiceNumber { get; set; } = string.Empty;
        public string CourseTitle { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "BDT";
        public string PaymentMethod { get; set; } = string.Empty;
        public string TransactionId { get; set; } = string.Empty;
        public DateTime IssueDateUtc { get; set; } = DateTime.UtcNow;
        public string? SecureDownloadUrl { get; set; }
    }

    public class EnrollmentConfirmationPayload
    {
        public string StudentName { get; set; } = string.Empty;
        public string CourseTitle { get; set; } = string.Empty;
        public string? InstructorName { get; set; }
        public DateTime EnrolledAtUtc { get; set; } = DateTime.UtcNow;
        public decimal CoursePrice { get; set; }
        public string Currency { get; set; } = "BDT";
        public string CourseAccessUrl { get; set; } = string.Empty;
    }

    public class PaymentFailurePayload
    {
        public string CustomerName { get; set; } = string.Empty;
        public string CourseTitle { get; set; } = string.Empty;
        public string? TransactionId { get; set; }
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "BDT";
        public DateTime FailureDateUtc { get; set; } = DateTime.UtcNow;
        public string SafeReason { get; set; } = "The payment could not be completed by the payment provider.";
        public string RetryPaymentUrl { get; set; } = string.Empty;
    }

    public class RefundNotificationPayload
    {
        public string CustomerName { get; set; } = string.Empty;
        public string CourseTitle { get; set; } = string.Empty;
        public string OriginalTransactionId { get; set; } = string.Empty;
        public string RefundReferenceId { get; set; } = string.Empty;
        public decimal RefundAmount { get; set; }
        public string Currency { get; set; } = "BDT";
        public DateTime RefundDateUtc { get; set; } = DateTime.UtcNow;
        public string Status { get; set; } = "Completed";
        public string? Reason { get; set; }
    }

    public class EmailLogDto
    {
        public Guid Id { get; set; }
        public string RecipientEmail { get; set; } = string.Empty;
        public string SenderEmail { get; set; } = string.Empty;
        public string Subject { get; set; } = string.Empty;
        public string TemplateKey { get; set; } = string.Empty;
        public string EventType { get; set; } = string.Empty;
        public string? RelatedUserId { get; set; }
        public Guid? RelatedPaymentId { get; set; }
        public Guid? RelatedEnrollmentId { get; set; }
        public Guid? RelatedInvoiceId { get; set; }
        public string? ResendEmailId { get; set; }
        public string DeliveryStatus { get; set; } = string.Empty;
        public DateTime? SentAt { get; set; }
        public DateTime? DeliveredAt { get; set; }
        public DateTime? BouncedAt { get; set; }
        public DateTime? FailedAt { get; set; }
        public string? LastError { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}

