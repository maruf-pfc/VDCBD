namespace VDCBD.API.DTOs.Email
{
    public class EmailAttachment
    {
        public string FileName { get; set; } = string.Empty;
        public string ContentType { get; set; } = "application/octet-stream";
        public byte[] Content { get; set; } = [];
    }

    public class EmailMessage
    {
        public string To { get; set; } = string.Empty;
        public string? ToName { get; set; }
        public string From { get; set; } = string.Empty;
        public string? FromName { get; set; }
        public string Subject { get; set; } = string.Empty;
        public string HtmlBody { get; set; } = string.Empty;
        public string? TextBody { get; set; }
        public string? ReplyTo { get; set; }
        public string? IdempotencyKey { get; set; }
        public List<EmailAttachment> Attachments { get; set; } = [];
        public Dictionary<string, string> Tags { get; set; } = [];
    }

    public class EmailSendResult
    {
        public bool Success { get; set; }
        public string? MessageId { get; set; }
        public string? Error { get; set; }
        public int StatusCode { get; set; }

        public static EmailSendResult Succeeded(string messageId, int statusCode = 200) =>
            new() { Success = true, MessageId = messageId, StatusCode = statusCode };

        public static EmailSendResult Failed(string error, int statusCode = 400) =>
            new() { Success = false, Error = error, StatusCode = statusCode };
    }
}

