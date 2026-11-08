using VDCBD.API.Models;

namespace VDCBD.API.Interfaces
{
    public interface IEmailNotificationService
    {
        Task QueueEmailVerificationAsync(ApplicationUser user, string verificationToken, string frontendBaseUrl, CancellationToken cancellationToken = default);
        Task QueuePasswordResetAsync(ApplicationUser user, string resetToken, string frontendBaseUrl, CancellationToken cancellationToken = default);
        Task QueueLoginNotificationAsync(ApplicationUser user, string? ipAddress, string? userAgent, string frontendBaseUrl, CancellationToken cancellationToken = default);
        Task QueueNewAccountConfirmationAsync(ApplicationUser user, string frontendBaseUrl, string? verificationToken = null, CancellationToken cancellationToken = default);
        Task QueuePaymentConfirmationAsync(PaymentRecord payment, Course course, ApplicationUser user, string frontendBaseUrl, CancellationToken cancellationToken = default);
        Task QueueInvoiceReceiptAsync(InvoiceRecord invoice, Course course, ApplicationUser user, string backendBaseUrl, CancellationToken cancellationToken = default);
        Task QueueEnrollmentConfirmationAsync(Enrollment enrollment, Course course, ApplicationUser user, string frontendBaseUrl, CancellationToken cancellationToken = default);
        Task QueuePaymentFailureAsync(PaymentRecord payment, Course course, ApplicationUser user, string safeReason, string frontendBaseUrl, CancellationToken cancellationToken = default);
        Task QueueRefundNotificationAsync(RefundRecord refund, PaymentRecord payment, Course course, ApplicationUser user, CancellationToken cancellationToken = default);
    }
}

