namespace VDCBD.API.Interfaces
{
    public interface IEmailService
    {
        Task SendPasswordResetEmailAsync(string toEmail, string recipientName, string resetLink);
        Task SendEmailAsync(string toEmail, string subject, string htmlBody);
    }
}
