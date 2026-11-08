using System.Net;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using VDCBD.API.DTOs.Email;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Email
{
    public class ResendEmailService : IEmailService
    {
        private readonly IResendApiClient _resendApiClient;
        private readonly ResendOptions _options;
        private readonly ILogger<ResendEmailService> _logger;

        public ResendEmailService(
            IResendApiClient resendApiClient,
            IOptions<ResendOptions> options,
            ILogger<ResendEmailService> logger)
        {
            _resendApiClient = resendApiClient;
            _options = options.Value;
            _logger = logger;
        }

        public async Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            return await _resendApiClient.SendEmailAsync(message, cancellationToken);
        }

        public async Task SendPasswordResetEmailAsync(string toEmail, string recipientName, string resetLink)
        {
            var displayName = string.IsNullOrWhiteSpace(recipientName) ? "Learner" : recipientName;
            var subject = "Reset your VDCBD password";

            var htmlBody = $@"
<!DOCTYPE html>
<html>
<head>
  <meta charset=""utf-8"">
  <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
  <title>{subject}</title>
</head>
<body style=""font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; color: #334155; margin: 0; padding: 24px;"">
  <table role=""presentation"" width=""100%"" border=""0"" cellspacing=""0"" cellpadding=""0"" style=""max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;"">
    <tr>
      <td style=""background-color: #135C7C; padding: 24px 32px; text-align: left;"">
        <h1 style=""color: #ffffff; margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px;"">VICTORY DESIGN &amp; CONSTRUCTION</h1>
        <p style=""color: #39C2E3; margin: 4px 0 0; font-size: 13px;"">Professional Engineering &amp; Architectural Solutions</p>
      </td>
    </tr>
    <tr>
      <td style=""padding: 32px;"">
        <h2 style=""color: #0f172a; margin-top: 0; font-size: 18px;"">Password Reset Request</h2>
        <p style=""font-size: 14px; line-height: 1.6; color: #475569;"">Hello {WebUtility.HtmlEncode(displayName)},</p>
        <p style=""font-size: 14px; line-height: 1.6; color: #475569;"">We received a request to reset your password for your VDCBD account. Click the button below to choose a new password:</p>
        <div style=""text-align: left; margin: 28px 0;"">
          <a href=""{resetLink}"" style=""display: inline-block; background-color: #135C7C; color: #ffffff; padding: 12px 28px; border-radius: 6px; font-weight: 600; text-decoration: none; font-size: 14px;"">Reset Password</a>
        </div>
        <p style=""font-size: 13px; line-height: 1.5; color: #64748b;"">Or copy and paste this link into your browser:</p>
        <p style=""font-size: 12px; line-height: 1.5; color: #135C7C; word-break: break-all;"">{resetLink}</p>
        <div style=""margin-top: 24px; padding: 12px 16px; background-color: #f1f5f9; border-left: 4px solid #135C7C; border-radius: 4px;"">
          <p style=""font-size: 12px; color: #475569; margin: 0;"">If you did not request this, you can safely ignore this email. This link will expire in 2 hours.</p>
        </div>
      </td>
    </tr>
    <tr>
      <td style=""background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; font-size: 12px; color: #64748b;"">
        <p style=""margin: 0 0 6px;"">Victory Design &amp; Construction (VDCBD) &bull; Dhaka, Bangladesh</p>
        <p style=""margin: 0;"">Support: <a href=""mailto:{_options.FromSupport}"" style=""color: #135C7C; text-decoration: none;"">{_options.FromSupport}</a> &bull; +88 01779481486</p>
      </td>
    </tr>
  </table>
</body>
</html>";

            var textBody = $@"Victory Design & Construction (VDCBD)
Reset Your Password

Hello {displayName},

We received a request to reset your password for your VDCBD account.
Reset link: {resetLink}

If you did not make this request, you can safely ignore this email. The link will expire in 2 hours.

Support: {_options.FromSupport} | +88 01779481486";

            var message = new EmailMessage
            {
                To = toEmail,
                ToName = displayName,
                From = _options.FromAuth,
                FromName = _options.AuthSenderName,
                Subject = subject,
                HtmlBody = htmlBody,
                TextBody = textBody,
                ReplyTo = _options.FromSupport
            };

            await SendAsync(message);
        }

        public async Task SendEmailAsync(string toEmail, string subject, string htmlBody)
        {
            var message = new EmailMessage
            {
                To = toEmail,
                From = _options.FromNotifications,
                FromName = _options.NotificationsSenderName,
                Subject = subject,
                HtmlBody = htmlBody,
                ReplyTo = _options.FromSupport
            };

            await SendAsync(message);
        }
    }
}

