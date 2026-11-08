using VDCBD.API.DTOs.Email;

namespace VDCBD.API.Interfaces
{
    public interface IEmailService
    {
        Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken cancellationToken = default);
        Task SendPasswordResetEmailAsync(string toEmail, string recipientName, string resetLink);
        Task SendEmailAsync(string toEmail, string subject, string htmlBody);
    }
}
