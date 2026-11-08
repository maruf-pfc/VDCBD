using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using VDCBD.API.DTOs.Email;

namespace VDCBD.API.Email
{
    public interface IResendApiClient
    {
        Task<EmailSendResult> SendEmailAsync(EmailMessage message, CancellationToken cancellationToken = default);
    }

    public class ResendApiClient : IResendApiClient
    {
        private readonly HttpClient _httpClient;
        private readonly ResendOptions _options;
        private readonly ILogger<ResendApiClient> _logger;

        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
            PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower
        };

        public ResendApiClient(
            HttpClient httpClient,
            IOptions<ResendOptions> options,
            ILogger<ResendApiClient> logger)
        {
            _httpClient = httpClient;
            _options = options.Value;
            _logger = logger;

            var baseUrl = string.IsNullOrWhiteSpace(_options.ApiBaseUrl)
                ? "https://api.resend.com"
                : _options.ApiBaseUrl.TrimEnd('/');
            _httpClient.BaseAddress = new Uri(baseUrl);
        }

        public async Task<EmailSendResult> SendEmailAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(_options.ApiKey))
            {
                const string error = "Resend API key is not configured. Email cannot be delivered.";
                _logger.LogError(error);
                return EmailSendResult.Failed(error, 500);
            }

            if (string.IsNullOrWhiteSpace(message.To))
            {
                return EmailSendResult.Failed("Recipient email (To) is required.", 400);
            }

            var fromAddress = !string.IsNullOrWhiteSpace(message.From)
                ? message.From
                : _options.FromNotifications;

            var formattedFrom = !string.IsNullOrWhiteSpace(message.FromName)
                ? $"{message.FromName} <{fromAddress}>"
                : fromAddress;

            var requestBody = new ResendEmailRequest
            {
                From = formattedFrom,
                To = [message.To],
                Subject = message.Subject,
                Html = message.HtmlBody,
                Text = message.TextBody,
                ReplyTo = !string.IsNullOrWhiteSpace(message.ReplyTo) ? [message.ReplyTo] : null,
                Attachments = message.Attachments.Count > 0
                    ? message.Attachments.Select(a => new ResendAttachment
                    {
                        Filename = a.FileName,
                        Content = Convert.ToBase64String(a.Content),
                        ContentType = a.ContentType
                    }).ToList()
                    : null,
                Tags = message.Tags.Count > 0
                    ? message.Tags.Select(kv => new ResendTag { Name = kv.Key, Value = kv.Value }).ToList()
                    : null
            };

            var jsonContent = JsonSerializer.Serialize(requestBody, JsonOptions);
            using var httpRequest = new HttpRequestMessage(HttpMethod.Post, "/emails")
            {
                Content = new StringContent(jsonContent, Encoding.UTF8, "application/json")
            };

            httpRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.ApiKey);

            if (!string.IsNullOrWhiteSpace(message.IdempotencyKey))
            {
                httpRequest.Headers.Add("Idempotency-Key", message.IdempotencyKey);
            }

            try
            {
                var response = await _httpClient.SendAsync(httpRequest, cancellationToken);
                var responseString = await response.Content.ReadAsStringAsync(cancellationToken);

                if (response.IsSuccessStatusCode)
                {
                    var successResult = JsonSerializer.Deserialize<ResendSuccessResponse>(responseString, JsonOptions);
                    var messageId = successResult?.Id ?? string.Empty;

                    _logger.LogInformation("Resend successfully dispatched email to {Recipient}. ResendId: {MessageId}",
                        message.To, messageId);

                    return EmailSendResult.Succeeded(messageId, (int)response.StatusCode);
                }

                _logger.LogError("Resend API rejected email to {Recipient}. Status: {StatusCode}, Body: {Response}",
                    message.To, response.StatusCode, responseString);

                string errorMessage;
                try
                {
                    var errorResult = JsonSerializer.Deserialize<ResendErrorResponse>(responseString, JsonOptions);
                    errorMessage = errorResult?.Message ?? $"Resend API error: {response.StatusCode}";
                }
                catch
                {
                    errorMessage = $"Resend HTTP {(int)response.StatusCode}: {responseString}";
                }

                return EmailSendResult.Failed(errorMessage, (int)response.StatusCode);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to connect to Resend API for recipient {Recipient}.", message.To);
                return EmailSendResult.Failed($"Network or Resend connectivity error: {ex.Message}", 503);
            }
        }

        private sealed class ResendEmailRequest
        {
            public string From { get; set; } = string.Empty;
            public List<string> To { get; set; } = [];
            public string Subject { get; set; } = string.Empty;
            public string Html { get; set; } = string.Empty;
            public string? Text { get; set; }
            public List<string>? ReplyTo { get; set; }
            public List<ResendAttachment>? Attachments { get; set; }
            public List<ResendTag>? Tags { get; set; }
        }

        private sealed class ResendAttachment
        {
            public string Filename { get; set; } = string.Empty;
            public string Content { get; set; } = string.Empty;
            public string? ContentType { get; set; }
        }

        private sealed class ResendTag
        {
            public string Name { get; set; } = string.Empty;
            public string Value { get; set; } = string.Empty;
        }

        private sealed class ResendSuccessResponse
        {
            public string Id { get; set; } = string.Empty;
        }

        private sealed class ResendErrorResponse
        {
            public string? Name { get; set; }
            public string? Message { get; set; }
            public int? StatusCode { get; set; }
        }
    }
}

