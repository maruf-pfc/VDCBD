using VDCBD.API.DTOs.Email;

namespace VDCBD.API.Interfaces
{
    public class RenderedEmail
    {
        public string Subject { get; set; } = string.Empty;
        public string HtmlBody { get; set; } = string.Empty;
        public string TextBody { get; set; } = string.Empty;
        public string SenderEmail { get; set; } = string.Empty;
        public string SenderName { get; set; } = string.Empty;
    }

    public interface IEmailTemplateService
    {
        RenderedEmail RenderEmail(string templateKey, string payloadJson);

        RenderedEmail RenderEmailVerification(EmailVerificationPayload payload);
        RenderedEmail RenderPasswordReset(PasswordResetPayload payload);
        RenderedEmail RenderLoginNotification(LoginNotificationPayload payload);
        RenderedEmail RenderNewAccountConfirmation(NewAccountPayload payload);
        RenderedEmail RenderPaymentConfirmation(PaymentConfirmationPayload payload);
        RenderedEmail RenderInvoiceDelivery(InvoiceDeliveryPayload payload);
        RenderedEmail RenderEnrollmentConfirmation(EnrollmentConfirmationPayload payload);
        RenderedEmail RenderPaymentFailure(PaymentFailurePayload payload);
        RenderedEmail RenderRefundNotification(RefundNotificationPayload payload);
    }
}

