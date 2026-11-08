using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Email;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;

namespace VDCBD.API.Email
{
    public class EmailNotificationService : IEmailNotificationService
    {
        private readonly AppDbContext _context;
        private readonly IEmailTemplateService _templateService;
        private readonly ResendOptions _options;
        private readonly ILogger<EmailNotificationService> _logger;

        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        public EmailNotificationService(
            AppDbContext context,
            IEmailTemplateService templateService,
            IOptions<ResendOptions> options,
            ILogger<EmailNotificationService> logger)
        {
            _context = context;
            _templateService = templateService;
            _options = options.Value;
            _logger = logger;
        }

        public async Task QueueEmailVerificationAsync(
            ApplicationUser user,
            string verificationToken,
            string frontendBaseUrl,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(user.Email)) return;

            var cleanBaseUrl = frontendBaseUrl.TrimEnd('/');
            var verificationUrl = $"{cleanBaseUrl}/auth/verify-email?email={Uri.EscapeDataString(user.Email)}&token={Uri.EscapeDataString(verificationToken)}";

            var payload = new EmailVerificationPayload
            {
                RecipientName = user.FullName,
                VerificationUrl = verificationUrl,
                ExpirationHours = 24
            };

            var rendered = _templateService.RenderEmailVerification(payload);
            var tokenHash = ComputeShortHash(verificationToken);
            var idempotencyKey = $"verify-{user.Id}-{tokenHash}";

            await QueueOutboxMessageAsync(
                eventType: "EmailVerificationRequested",
                recipientEmail: user.Email,
                recipientName: user.FullName,
                senderEmail: rendered.SenderEmail,
                senderName: rendered.SenderName,
                subject: rendered.Subject,
                templateKey: "VerifyEmail",
                payloadJson: JsonSerializer.Serialize(payload, JsonOptions),
                idempotencyKey: idempotencyKey,
                relatedUserId: user.Id,
                cancellationToken: cancellationToken);
        }

        public async Task QueuePasswordResetAsync(
            ApplicationUser user,
            string resetToken,
            string frontendBaseUrl,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(user.Email)) return;

            var cleanBaseUrl = frontendBaseUrl.TrimEnd('/');
            var resetUrl = $"{cleanBaseUrl}/auth/reset-password?email={Uri.EscapeDataString(user.Email)}&token={Uri.EscapeDataString(resetToken)}";

            var payload = new PasswordResetPayload
            {
                RecipientName = user.FullName,
                ResetUrl = resetUrl,
                ExpirationHours = 2
            };

            var rendered = _templateService.RenderPasswordReset(payload);
            var tokenHash = ComputeShortHash(resetToken);
            var idempotencyKey = $"reset-{user.Id}-{tokenHash}";

            await QueueOutboxMessageAsync(
                eventType: "PasswordResetRequested",
                recipientEmail: user.Email,
                recipientName: user.FullName,
                senderEmail: rendered.SenderEmail,
                senderName: rendered.SenderName,
                subject: rendered.Subject,
                templateKey: "PasswordReset",
                payloadJson: JsonSerializer.Serialize(payload, JsonOptions),
                idempotencyKey: idempotencyKey,
                relatedUserId: user.Id,
                cancellationToken: cancellationToken);
        }

        public async Task QueueLoginNotificationAsync(
            ApplicationUser user,
            string? ipAddress,
            string? userAgent,
            string frontendBaseUrl,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(user.Email)) return;

            var cleanBaseUrl = frontendBaseUrl.TrimEnd('/');
            var payload = new LoginNotificationPayload
            {
                RecipientName = user.FullName,
                LoginTimeUtc = DateTime.UtcNow,
                IpAddress = ipAddress,
                UserAgent = userAgent,
                SecuritySettingsUrl = $"{cleanBaseUrl}/dashboard/profile"
            };

            var rendered = _templateService.RenderLoginNotification(payload);
            // Deduplicate login notifications within a 2-minute window for the same IP
            var minuteBucket = DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 120;
            var idempotencyKey = $"login-{user.Id}-{ipAddress ?? "unknown"}-{minuteBucket}";

            await QueueOutboxMessageAsync(
                eventType: "UserLoginSucceeded",
                recipientEmail: user.Email,
                recipientName: user.FullName,
                senderEmail: rendered.SenderEmail,
                senderName: rendered.SenderName,
                subject: rendered.Subject,
                templateKey: "LoginNotification",
                payloadJson: JsonSerializer.Serialize(payload, JsonOptions),
                idempotencyKey: idempotencyKey,
                relatedUserId: user.Id,
                cancellationToken: cancellationToken);
        }

        public async Task QueueNewAccountConfirmationAsync(
            ApplicationUser user,
            string frontendBaseUrl,
            string? verificationToken = null,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(user.Email)) return;

            var cleanBaseUrl = frontendBaseUrl.TrimEnd('/');
            var verificationUrl = !string.IsNullOrWhiteSpace(verificationToken)
                ? $"{cleanBaseUrl}/auth/verify-email?email={Uri.EscapeDataString(user.Email)}&token={Uri.EscapeDataString(verificationToken)}"
                : null;

            var payload = new NewAccountPayload
            {
                RecipientName = user.FullName,
                AccountEmail = user.Email,
                LoginUrl = $"{cleanBaseUrl}/auth/login",
                IsEmailVerified = user.EmailConfirmed,
                VerificationUrl = verificationUrl
            };

            var rendered = _templateService.RenderNewAccountConfirmation(payload);
            var idempotencyKey = $"welcome-{user.Id}";

            await QueueOutboxMessageAsync(
                eventType: "NewAccountConfirmed",
                recipientEmail: user.Email,
                recipientName: user.FullName,
                senderEmail: rendered.SenderEmail,
                senderName: rendered.SenderName,
                subject: rendered.Subject,
                templateKey: "NewAccountConfirmation",
                payloadJson: JsonSerializer.Serialize(payload, JsonOptions),
                idempotencyKey: idempotencyKey,
                relatedUserId: user.Id,
                cancellationToken: cancellationToken);
        }

        public async Task QueuePaymentConfirmationAsync(
            PaymentRecord payment,
            Course course,
            ApplicationUser user,
            string frontendBaseUrl,
            CancellationToken cancellationToken = default)
        {
            var recipientEmail = user.Email;
            if (string.IsNullOrWhiteSpace(recipientEmail)) return;

            var cleanBaseUrl = frontendBaseUrl.TrimEnd('/');
            var payload = new PaymentConfirmationPayload
            {
                CustomerName = user.FullName,
                CourseTitle = course.Title,
                Amount = payment.Amount,
                Currency = payment.Currency,
                TransactionId = payment.TransactionId ?? string.Empty,
                PaymentMethod = payment.PaymentMethod ?? "Card / Online",
                PaymentDateUtc = payment.CreatedAt,
                DashboardUrl = $"{cleanBaseUrl}/dashboard/courses"
            };

            var rendered = _templateService.RenderPaymentConfirmation(payload);
            var idempotencyKey = $"payment-confirm-{payment.Id}";

            await QueueOutboxMessageAsync(
                eventType: "PaymentSucceeded",
                recipientEmail: recipientEmail,
                recipientName: user.FullName,
                senderEmail: rendered.SenderEmail,
                senderName: rendered.SenderName,
                subject: rendered.Subject,
                templateKey: "PaymentConfirmation",
                payloadJson: JsonSerializer.Serialize(payload, JsonOptions),
                idempotencyKey: idempotencyKey,
                relatedUserId: user.Id,
                relatedPaymentId: payment.Id,
                cancellationToken: cancellationToken);
        }

        public async Task QueueInvoiceReceiptAsync(
            InvoiceRecord invoice,
            Course course,
            ApplicationUser user,
            string backendBaseUrl,
            CancellationToken cancellationToken = default)
        {
            var recipientEmail = !string.IsNullOrWhiteSpace(invoice.CustomerEmail) ? invoice.CustomerEmail : user.Email;
            if (string.IsNullOrWhiteSpace(recipientEmail)) return;

            var cleanBackendUrl = backendBaseUrl.TrimEnd('/');
            var downloadUrl = $"{cleanBackendUrl}/api/payment/invoice/{invoice.PaymentId}";

            var payload = new InvoiceDeliveryPayload
            {
                CustomerName = invoice.CustomerName,
                CustomerEmail = recipientEmail,
                InvoiceNumber = invoice.InvoiceNumber,
                CourseTitle = course.Title,
                Amount = invoice.Amount,
                Currency = invoice.Currency,
                PaymentMethod = invoice.PaymentMethod,
                TransactionId = invoice.TransactionId,
                IssueDateUtc = invoice.IssueDate,
                SecureDownloadUrl = downloadUrl
            };

            var rendered = _templateService.RenderInvoiceDelivery(payload);
            var idempotencyKey = $"invoice-deliver-{invoice.Id}";

            await QueueOutboxMessageAsync(
                eventType: "InvoiceGenerated",
                recipientEmail: recipientEmail,
                recipientName: invoice.CustomerName,
                senderEmail: rendered.SenderEmail,
                senderName: rendered.SenderName,
                subject: rendered.Subject,
                templateKey: "InvoiceDelivery",
                payloadJson: JsonSerializer.Serialize(payload, JsonOptions),
                idempotencyKey: idempotencyKey,
                relatedUserId: user.Id,
                relatedPaymentId: invoice.PaymentId,
                relatedInvoiceId: invoice.Id,
                cancellationToken: cancellationToken);
        }

        public async Task QueueEnrollmentConfirmationAsync(
            Enrollment enrollment,
            Course course,
            ApplicationUser user,
            string frontendBaseUrl,
            CancellationToken cancellationToken = default)
        {
            var recipientEmail = user.Email;
            if (string.IsNullOrWhiteSpace(recipientEmail)) return;

            var cleanBaseUrl = frontendBaseUrl.TrimEnd('/');
            var payload = new EnrollmentConfirmationPayload
            {
                StudentName = user.FullName,
                CourseTitle = course.Title,
                InstructorName = course.InstructorName,
                EnrolledAtUtc = enrollment.EnrolledAt,
                CoursePrice = course.Price,
                Currency = "BDT",
                CourseAccessUrl = $"{cleanBaseUrl}/learn/{course.Id}"
            };

            var rendered = _templateService.RenderEnrollmentConfirmation(payload);
            var idempotencyKey = $"enrollment-confirm-{enrollment.Id}";

            await QueueOutboxMessageAsync(
                eventType: "EnrollmentConfirmed",
                recipientEmail: recipientEmail,
                recipientName: user.FullName,
                senderEmail: rendered.SenderEmail,
                senderName: rendered.SenderName,
                subject: rendered.Subject,
                templateKey: "EnrollmentConfirmation",
                payloadJson: JsonSerializer.Serialize(payload, JsonOptions),
                idempotencyKey: idempotencyKey,
                relatedUserId: user.Id,
                relatedEnrollmentId: enrollment.Id,
                cancellationToken: cancellationToken);
        }

        public async Task QueuePaymentFailureAsync(
            PaymentRecord payment,
            Course course,
            ApplicationUser user,
            string safeReason,
            string frontendBaseUrl,
            CancellationToken cancellationToken = default)
        {
            var recipientEmail = user.Email;
            if (string.IsNullOrWhiteSpace(recipientEmail)) return;

            var cleanBaseUrl = frontendBaseUrl.TrimEnd('/');
            var payload = new PaymentFailurePayload
            {
                CustomerName = user.FullName,
                CourseTitle = course.Title,
                TransactionId = payment.TransactionId,
                Amount = payment.Amount,
                Currency = payment.Currency,
                FailureDateUtc = DateTime.UtcNow,
                SafeReason = safeReason,
                RetryPaymentUrl = $"{cleanBaseUrl}/courses/{course.Id}"
            };

            var rendered = _templateService.RenderPaymentFailure(payload);
            var idempotencyKey = $"payment-fail-{payment.Id}-{payment.Status}";

            await QueueOutboxMessageAsync(
                eventType: "PaymentFailed",
                recipientEmail: recipientEmail,
                recipientName: user.FullName,
                senderEmail: rendered.SenderEmail,
                senderName: rendered.SenderName,
                subject: rendered.Subject,
                templateKey: "PaymentFailure",
                payloadJson: JsonSerializer.Serialize(payload, JsonOptions),
                idempotencyKey: idempotencyKey,
                relatedUserId: user.Id,
                relatedPaymentId: payment.Id,
                cancellationToken: cancellationToken);
        }

        public async Task QueueRefundNotificationAsync(
            RefundRecord refund,
            PaymentRecord payment,
            Course course,
            ApplicationUser user,
            CancellationToken cancellationToken = default)
        {
            var recipientEmail = user.Email;
            if (string.IsNullOrWhiteSpace(recipientEmail)) return;

            var payload = new RefundNotificationPayload
            {
                CustomerName = user.FullName,
                CourseTitle = course.Title,
                OriginalTransactionId = payment.TransactionId ?? string.Empty,
                RefundReferenceId = refund.RefundTransactionId,
                RefundAmount = refund.Amount,
                Currency = refund.Currency,
                RefundDateUtc = refund.ProcessedAt ?? refund.CreatedAt,
                Status = refund.Status,
                Reason = refund.Reason
            };

            var rendered = _templateService.RenderRefundNotification(payload);
            var idempotencyKey = $"refund-notify-{refund.Id}";

            await QueueOutboxMessageAsync(
                eventType: "RefundCompleted",
                recipientEmail: recipientEmail,
                recipientName: user.FullName,
                senderEmail: rendered.SenderEmail,
                senderName: rendered.SenderName,
                subject: rendered.Subject,
                templateKey: "RefundNotification",
                payloadJson: JsonSerializer.Serialize(payload, JsonOptions),
                idempotencyKey: idempotencyKey,
                relatedUserId: user.Id,
                relatedPaymentId: payment.Id,
                cancellationToken: cancellationToken);
        }

        private async Task QueueOutboxMessageAsync(
            string eventType,
            string recipientEmail,
            string? recipientName,
            string senderEmail,
            string? senderName,
            string subject,
            string templateKey,
            string payloadJson,
            string idempotencyKey,
            string? relatedUserId = null,
            Guid? relatedPaymentId = null,
            Guid? relatedEnrollmentId = null,
            Guid? relatedInvoiceId = null,
            CancellationToken cancellationToken = default)
        {
            // Check if this idempotency key was already queued
            var exists = await _context.EmailOutboxes
                .AnyAsync(o => o.IdempotencyKey == idempotencyKey, cancellationToken);

            if (exists)
            {
                _logger.LogInformation("Skipping duplicate email outbox queue for IdempotencyKey: {Key}", idempotencyKey);
                return;
            }

            var outboxItem = new EmailOutbox
            {
                EventType = eventType,
                RecipientEmail = recipientEmail,
                RecipientName = recipientName,
                SenderEmail = senderEmail,
                SenderName = senderName,
                Subject = subject,
                TemplateKey = templateKey,
                PayloadJson = payloadJson,
                IdempotencyKey = idempotencyKey,
                Status = EmailOutboxStatus.Pending,
                AttemptCount = 0,
                NextAttemptAt = DateTime.UtcNow,
                CreatedAt = DateTime.UtcNow,
                RelatedUserId = relatedUserId,
                RelatedPaymentId = relatedPaymentId,
                RelatedEnrollmentId = relatedEnrollmentId,
                RelatedInvoiceId = relatedInvoiceId
            };

            _context.EmailOutboxes.Add(outboxItem);
            _logger.LogInformation("Queued email outbox item for {Recipient} (Event: {Event}, Key: {Key})",
                recipientEmail, eventType, idempotencyKey);
        }

        private static string ComputeShortHash(string input)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
            return Convert.ToHexString(bytes)[..12].ToLowerInvariant();
        }
    }
}

