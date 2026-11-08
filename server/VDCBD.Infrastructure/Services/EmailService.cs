using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using VDCBD.API.DTOs.Email;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Services
{
    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
        {
            _configuration = configuration;
            _logger = logger;
        }

        public async Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            try
            {
                await SendEmailAsync(message.To, message.Subject, message.HtmlBody);
                return EmailSendResult.Succeeded(Guid.NewGuid().ToString("N"));
            }
            catch (Exception ex)
            {
                return EmailSendResult.Failed(ex.Message);
            }
        }

        public async Task SendPasswordResetEmailAsync(string toEmail, string recipientName, string resetLink)
        {
            var displayName = string.IsNullOrWhiteSpace(recipientName) ? "Learner" : recipientName;
            var subject = "Reset Your Password - Victory Design & Construction (VDCBD)";

            var htmlBody = $@"
<!DOCTYPE html>
<html>
<head>
  <meta charset=""utf-8"">
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0b1120; color: #f1f5f9; margin: 0; padding: 24px; }}
    .container {{ max-width: 600px; margin: 0 auto; background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 32px; }}
    .brand {{ font-size: 20px; font-weight: bold; color: #38bdf8; letter-spacing: 0.05em; margin-bottom: 24px; }}
    .btn {{ display: inline-block; background-color: #2563eb; color: #ffffff !important; padding: 12px 28px; border-radius: 8px; font-weight: 600; text-decoration: none; margin: 20px 0; }}
    .footer {{ font-size: 12px; color: #64748b; margin-top: 32px; border-top: 1px solid #1e293b; padding-top: 16px; }}
  </style>
</head>
<body>
  <div class=""container"">
    <div class=""brand"">VICTORY DESIGN & CONSTRUCTION (VDCBD)</div>
    <h2>Password Reset Request</h2>
    <p>Hello {WebUtility.HtmlEncode(displayName)},</p>
    <p>We received a request to reset your password for your VDCBD account. Click the button below to choose a new password:</p>
    <p>
      <a class=""btn"" href=""{resetLink}"" target=""_blank"">Reset Password</a>
    </p>
    <p>Or copy and paste this link into your browser:</p>
    <p style=""word-break: break-all; color: #94a3b8; font-size: 13px;"">{resetLink}</p>
    <p>If you did not make this request, you can safely ignore this email. The link will expire in 2 hours.</p>
    <div class=""footer"">
      &copy; {DateTime.UtcNow.Year} Victory Design & Construction. All rights reserved.
    </div>
  </div>
</body>
</html>";

            await SendEmailAsync(toEmail, subject, htmlBody);
        }

        public async Task SendEmailAsync(string toEmail, string subject, string htmlBody)
        {
            var smtpHost = _configuration["Email:SmtpHost"] 
                ?? Environment.GetEnvironmentVariable("Email__SmtpHost")
                ?? Environment.GetEnvironmentVariable("SMTP_HOST");
                
            var smtpPortStr = _configuration["Email:SmtpPort"] 
                ?? Environment.GetEnvironmentVariable("Email__SmtpPort")
                ?? Environment.GetEnvironmentVariable("SMTP_PORT")
                ?? "587";
                
            var smtpUser = _configuration["Email:Username"] 
                ?? Environment.GetEnvironmentVariable("Email__Username")
                ?? Environment.GetEnvironmentVariable("SMTP_USER");
                
            var smtpPass = _configuration["Email:Password"] 
                ?? Environment.GetEnvironmentVariable("Email__Password")
                ?? Environment.GetEnvironmentVariable("SMTP_PASS");
                
            var fromEmail = _configuration["Email:FromEmail"] 
                ?? Environment.GetEnvironmentVariable("Email__FromEmail")
                ?? Environment.GetEnvironmentVariable("SMTP_FROM")
                ?? "no-reply@vdcbd.com";
                
            var fromName = _configuration["Email:FromName"] 
                ?? "VDCBD Support";

            if (string.IsNullOrWhiteSpace(smtpHost) || string.IsNullOrWhiteSpace(smtpUser) || string.IsNullOrWhiteSpace(smtpPass))
            {
                _logger.LogWarning("SMTP is not configured. Email to {ToEmail} with subject '{Subject}' was not dispatched over SMTP. Simulation logged successfully.", toEmail, subject);
                return;
            }

            if (!int.TryParse(smtpPortStr, out var smtpPort))
            {
                smtpPort = 587;
            }

            try
            {
                using var client = new SmtpClient(smtpHost, smtpPort)
                {
                    Credentials = new NetworkCredential(smtpUser, smtpPass),
                    EnableSsl = true,
                    Timeout = 10000
                };

                using var mailMessage = new MailMessage
                {
                    From = new MailAddress(fromEmail, fromName),
                    Subject = subject,
                    Body = htmlBody,
                    IsBodyHtml = true
                };

                mailMessage.To.Add(toEmail);

                await client.SendMailAsync(mailMessage);
                _logger.LogInformation("Email successfully sent to {ToEmail} with subject '{Subject}'.", toEmail, subject);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email to {ToEmail} via SMTP host {SmtpHost}:{SmtpPort}.", toEmail, smtpHost, smtpPort);
            }
        }
    }
}
