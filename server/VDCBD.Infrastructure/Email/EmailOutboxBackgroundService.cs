using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Email;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;

namespace VDCBD.API.Email
{
    public class EmailOutboxBackgroundService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<EmailOutboxBackgroundService> _logger;

        public EmailOutboxBackgroundService(
            IServiceProvider serviceProvider,
            ILogger<EmailOutboxBackgroundService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("EmailOutboxBackgroundService worker started.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    var processedCount = await ProcessPendingBatchAsync(stoppingToken);

                    // If we processed items, pause briefly; if idle, wait a standard interval
                    var delayMs = processedCount > 0 ? 1000 : 4000;
                    await Task.Delay(delayMs, stoppingToken);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Unexpected error occurred during email outbox batch processing.");
                    await Task.Delay(5000, stoppingToken);
                }
            }

            _logger.LogInformation("EmailOutboxBackgroundService worker stopped.");
        }

        public async Task<int> ProcessPendingBatchAsync(CancellationToken cancellationToken = default)
        {
            using var scope = _serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var emailService = scope.ServiceProvider.GetRequiredService<IEmailService>();
            var templateService = scope.ServiceProvider.GetRequiredService<IEmailTemplateService>();
            var pdfService = scope.ServiceProvider.GetRequiredService<IInvoicePdfService>();

            var now = DateTime.UtcNow;

            var pendingItems = await dbContext.EmailOutboxes
                .Where(o => o.Status == EmailOutboxStatus.Pending && (o.NextAttemptAt == null || o.NextAttemptAt <= now))
                .OrderBy(o => o.CreatedAt)
                .Take(20)
                .ToListAsync(cancellationToken);

            if (pendingItems.Count == 0)
            {
                return 0;
            }

            foreach (var item in pendingItems)
            {
                item.Status = EmailOutboxStatus.Processing;
                item.UpdatedAt = DateTime.UtcNow;
            }

            await dbContext.SaveChangesAsync(cancellationToken);

            foreach (var item in pendingItems)
            {
                try
                {
                    var payloadJson = item.PayloadJson;

                    // If NewAccountConfirmation, suppress verify prompts if user is already verified
                    if (item.TemplateKey == "NewAccountConfirmation" && !string.IsNullOrWhiteSpace(item.RelatedUserId))
                    {
                        var relatedUser = await dbContext.Users.FindAsync(new object[] { item.RelatedUserId }, cancellationToken);
                        if (relatedUser != null && relatedUser.EmailConfirmed)
                        {
                            var payload = JsonSerializer.Deserialize<NewAccountPayload>(payloadJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                            if (payload != null && (!payload.IsEmailVerified || !string.IsNullOrWhiteSpace(payload.VerificationUrl)))
                            {
                                payload.IsEmailVerified = true;
                                payload.VerificationUrl = null;
                                payloadJson = JsonSerializer.Serialize(payload, new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase });
                                item.PayloadJson = payloadJson;
                            }
                        }
                    }

                    var rendered = templateService.RenderEmail(item.TemplateKey, payloadJson);

                    var emailMessage = new EmailMessage
                    {
                        To = item.RecipientEmail,
                        ToName = item.RecipientName,
                        From = item.SenderEmail,
                        FromName = item.SenderName,
                        Subject = rendered.Subject,
                        HtmlBody = rendered.HtmlBody,
                        TextBody = rendered.TextBody,
                        IdempotencyKey = item.IdempotencyKey
                    };

                    // If this is an Invoice delivery email, generate and attach the official PDF
                    if (item.TemplateKey == "InvoiceDelivery" && item.RelatedInvoiceId.HasValue)
                    {
                        var invoice = await dbContext.Invoices
                            .Include(i => i.Course)
                            .Include(i => i.User)
                            .FirstOrDefaultAsync(i => i.Id == item.RelatedInvoiceId.Value, cancellationToken);

                        if (invoice != null && invoice.Course != null && invoice.User != null)
                        {
                            var pdfBytes = await pdfService.GenerateInvoicePdfAsync(invoice, invoice.Course, invoice.User);
                            emailMessage.Attachments.Add(new EmailAttachment
                            {
                                FileName = $"receipt-{invoice.InvoiceNumber}.pdf",
                                ContentType = "application/pdf",
                                Content = pdfBytes
                            });
                        }
                    }

                    var sendResult = await emailService.SendAsync(emailMessage, cancellationToken);

                    if (sendResult.Success)
                    {
                        item.Status = EmailOutboxStatus.Sent;
                        item.ResendEmailId = sendResult.MessageId;
                        item.UpdatedAt = DateTime.UtcNow;
                        item.LastError = null;

                        var emailLog = new EmailLog
                        {
                            RecipientEmail = item.RecipientEmail,
                            SenderEmail = item.SenderEmail,
                            Subject = item.Subject,
                            TemplateKey = item.TemplateKey,
                            EventType = item.EventType,
                            RelatedUserId = item.RelatedUserId,
                            RelatedPaymentId = item.RelatedPaymentId,
                            RelatedEnrollmentId = item.RelatedEnrollmentId,
                            RelatedInvoiceId = item.RelatedInvoiceId,
                            ResendEmailId = sendResult.MessageId,
                            DeliveryStatus = "Sent",
                            SentAt = DateTime.UtcNow,
                            CreatedAt = DateTime.UtcNow
                        };
                        dbContext.EmailLogs.Add(emailLog);

                        _logger.LogInformation("Dispatched outbox email {Id} to {Recipient}. ResendId: {ResendId}",
                            item.Id, item.RecipientEmail, sendResult.MessageId);
                    }
                    else
                    {
                        item.AttemptCount++;
                        item.UpdatedAt = DateTime.UtcNow;
                        item.LastError = sendResult.Error;

                        // Permanent failure or max attempts
                        if (item.AttemptCount >= 5 || (sendResult.StatusCode >= 400 && sendResult.StatusCode < 500 && sendResult.StatusCode != 429))
                        {
                            item.Status = EmailOutboxStatus.Failed;

                            var failedLog = new EmailLog
                            {
                                RecipientEmail = item.RecipientEmail,
                                SenderEmail = item.SenderEmail,
                                Subject = item.Subject,
                                TemplateKey = item.TemplateKey,
                                EventType = item.EventType,
                                RelatedUserId = item.RelatedUserId,
                                RelatedPaymentId = item.RelatedPaymentId,
                                RelatedEnrollmentId = item.RelatedEnrollmentId,
                                RelatedInvoiceId = item.RelatedInvoiceId,
                                DeliveryStatus = "Failed",
                                FailedAt = DateTime.UtcNow,
                                LastError = sendResult.Error,
                                CreatedAt = DateTime.UtcNow
                            };
                            dbContext.EmailLogs.Add(failedLog);

                            _logger.LogError("Outbox email {Id} permanently failed after {Attempts} attempts. Error: {Error}",
                                item.Id, item.AttemptCount, sendResult.Error);
                        }
                        else
                        {
                            item.Status = EmailOutboxStatus.Pending;
                            var backoffSeconds = (int)(Math.Pow(2, item.AttemptCount) * 15);
                            item.NextAttemptAt = DateTime.UtcNow.AddSeconds(backoffSeconds);

                            _logger.LogWarning("Outbox email {Id} failed (attempt {Attempt}/5). Retrying in {Secs}s. Error: {Error}",
                                item.Id, item.AttemptCount, backoffSeconds, sendResult.Error);
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Unexpected error processing outbox item {Id}.", item.Id);
                    item.AttemptCount++;
                    item.Status = item.AttemptCount >= 5 ? EmailOutboxStatus.Failed : EmailOutboxStatus.Pending;
                    item.NextAttemptAt = DateTime.UtcNow.AddMinutes(5);
                    item.LastError = ex.Message;
                    item.UpdatedAt = DateTime.UtcNow;
                }
            }

            await dbContext.SaveChangesAsync(cancellationToken);
            return pendingItems.Count;
        }
    }
}

