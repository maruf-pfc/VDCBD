using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using VDCBD.API.Configs;

namespace VDCBD.API.Email
{
    public interface IResendWebhookHandler
    {
        bool VerifySignature(string rawBody, string svixId, string svixTimestamp, string svixSignature);
        Task<bool> HandleWebhookEventAsync(string rawBody, CancellationToken cancellationToken = default);
    }

    public class ResendWebhookHandler : IResendWebhookHandler
    {
        private readonly AppDbContext _context;
        private readonly ResendOptions _options;
        private readonly ILogger<ResendWebhookHandler> _logger;

        public ResendWebhookHandler(
            AppDbContext context,
            IOptions<ResendOptions> options,
            ILogger<ResendWebhookHandler> logger)
        {
            _context = context;
            _options = options.Value;
            _logger = logger;
        }

        public bool VerifySignature(string rawBody, string svixId, string svixTimestamp, string svixSignature)
        {
            var secret = _options.WebhookSecret;
            if (string.IsNullOrWhiteSpace(secret))
            {
                _logger.LogWarning("Resend webhook secret is not configured; cannot verify signature.");
                return false;
            }

            if (string.IsNullOrWhiteSpace(svixId) || string.IsNullOrWhiteSpace(svixTimestamp) || string.IsNullOrWhiteSpace(svixSignature))
            {
                _logger.LogWarning("Missing required Svix webhook headers.");
                return false;
            }

            // Verify timestamp freshness (5 minutes tolerance)
            if (!long.TryParse(svixTimestamp, out var timestamp))
            {
                return false;
            }

            var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (Math.Abs(now - timestamp) > 300)
            {
                _logger.LogWarning("Svix webhook timestamp expired or out of tolerance. Drift: {Drift}s", now - timestamp);
                return false;
            }

            byte[] secretBytes;
            if (secret.StartsWith("whsec_"))
            {
                try
                {
                    secretBytes = Convert.FromBase64String(secret[6..]);
                }
                catch
                {
                    secretBytes = Encoding.UTF8.GetBytes(secret);
                }
            }
            else
            {
                secretBytes = Encoding.UTF8.GetBytes(secret);
            }

            var toSign = $"{svixId}.{svixTimestamp}.{rawBody}";
            var toSignBytes = Encoding.UTF8.GetBytes(toSign);

            using var hmac = new HMACSHA256(secretBytes);
            var expectedHash = hmac.ComputeHash(toSignBytes);
            var expectedSignature = Convert.ToBase64String(expectedHash);

            var passedSignatures = svixSignature.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            foreach (var sig in passedSignatures)
            {
                var sigValue = sig;
                if (sig.StartsWith("v1,"))
                {
                    sigValue = sig[3..];
                }

                if (CryptographicOperations.FixedTimeEquals(
                    Encoding.UTF8.GetBytes(expectedSignature),
                    Encoding.UTF8.GetBytes(sigValue)))
                {
                    return true;
                }
            }

            _logger.LogWarning("Svix webhook signature verification failed.");
            return false;
        }

        public async Task<bool> HandleWebhookEventAsync(string rawBody, CancellationToken cancellationToken = default)
        {
            using var doc = JsonDocument.Parse(rawBody);
            var root = doc.RootElement;

            if (!root.TryGetProperty("type", out var typeProp))
            {
                _logger.LogWarning("Webhook payload missing 'type' property.");
                return false;
            }

            var eventType = typeProp.GetString() ?? string.Empty;

            if (!root.TryGetProperty("data", out var dataProp))
            {
                _logger.LogWarning("Webhook payload missing 'data' property.");
                return false;
            }

            string? emailId = null;
            if (dataProp.TryGetProperty("email_id", out var emailIdProp))
            {
                emailId = emailIdProp.GetString();
            }

            if (string.IsNullOrWhiteSpace(emailId))
            {
                _logger.LogInformation("Webhook event '{Type}' did not contain an email_id.", eventType);
                return true;
            }

            var emailLog = await _context.EmailLogs
                .FirstOrDefaultAsync(l => l.ResendEmailId == emailId, cancellationToken);

            if (emailLog == null)
            {
                _logger.LogInformation("No email log matched Resend email id: {EmailId} for event {Event}", emailId, eventType);
                return true;
            }

            var now = DateTime.UtcNow;

            switch (eventType.ToLowerInvariant())
            {
                case "email.sent":
                    emailLog.DeliveryStatus = "Sent";
                    emailLog.SentAt ??= now;
                    break;

                case "email.delivered":
                    emailLog.DeliveryStatus = "Delivered";
                    emailLog.DeliveredAt = now;
                    break;

                case "email.delivery_delayed":
                    emailLog.DeliveryStatus = "DeliveryDelayed";
                    break;

                case "email.bounced":
                    emailLog.DeliveryStatus = "Bounced";
                    emailLog.BouncedAt = now;
                    if (dataProp.TryGetProperty("reason", out var bounceReason))
                    {
                        emailLog.LastError = bounceReason.GetString();
                    }
                    break;

                case "email.complained":
                    emailLog.DeliveryStatus = "Complained";
                    break;

                case "email.failed":
                    emailLog.DeliveryStatus = "Failed";
                    emailLog.FailedAt = now;
                    if (dataProp.TryGetProperty("reason", out var failReason))
                    {
                        emailLog.LastError = failReason.GetString();
                    }
                    break;

                default:
                    _logger.LogInformation("Unhandled Resend event type: {Type}", eventType);
                    break;
            }

            emailLog.UpdatedAt = now;
            await _context.SaveChangesAsync(cancellationToken);

            _logger.LogInformation("Updated email log {Id} status to {Status} for ResendId: {EmailId}",
                emailLog.Id, emailLog.DeliveryStatus, emailId);

            return true;
        }
    }
}

