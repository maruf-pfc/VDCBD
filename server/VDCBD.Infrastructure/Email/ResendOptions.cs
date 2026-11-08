namespace VDCBD.API.Email
{
    public class ResendOptions
    {
        public const string SectionName = "Resend";

        public string ApiKey { get; set; } = string.Empty;
        public string ApiBaseUrl { get; set; } = "https://api.resend.com";
        public string WebhookSecret { get; set; } = string.Empty;

        // Verified domain addresses
        public string FromAuth { get; set; } = "auth@contact.vdcbd.com";
        public string FromNotifications { get; set; } = "notifications@contact.vdcbd.com";
        public string FromBilling { get; set; } = "billing@contact.vdcbd.com";
        public string FromSupport { get; set; } = "support@contact.vdcbd.com";

        public string AuthSenderName { get; set; } = "Victory Design & Construction";
        public string NotificationsSenderName { get; set; } = "VDCBD Notifications";
        public string BillingSenderName { get; set; } = "VDCBD Billing";
        public string SupportSenderName { get; set; } = "VDCBD Support";

        public void Validate()
        {
            if (string.IsNullOrWhiteSpace(ApiKey))
            {
                throw new InvalidOperationException(
                    "Resend:ApiKey is missing or empty. Please set RESEND_API_KEY or configure Resend:ApiKey in environment variables.");
            }
        }
    }
}

