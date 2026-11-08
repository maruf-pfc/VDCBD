using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Options;
using VDCBD.API.DTOs.Email;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Email
{
    public class EmailTemplateService : IEmailTemplateService
    {
        private readonly ResendOptions _options;

        public EmailTemplateService(IOptions<ResendOptions> options)
        {
            _options = options.Value;
        }

        public RenderedEmail RenderEmail(string templateKey, string payloadJson)
        {
            var jsonOptions = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
            return templateKey switch
            {
                "VerifyEmail" => RenderEmailVerification(
                    JsonSerializer.Deserialize<EmailVerificationPayload>(payloadJson, jsonOptions) ?? new()),
                "PasswordReset" => RenderPasswordReset(
                    JsonSerializer.Deserialize<PasswordResetPayload>(payloadJson, jsonOptions) ?? new()),
                "LoginNotification" => RenderLoginNotification(
                    JsonSerializer.Deserialize<LoginNotificationPayload>(payloadJson, jsonOptions) ?? new()),
                "NewAccountConfirmation" => RenderNewAccountConfirmation(
                    JsonSerializer.Deserialize<NewAccountPayload>(payloadJson, jsonOptions) ?? new()),
                "PaymentConfirmation" => RenderPaymentConfirmation(
                    JsonSerializer.Deserialize<PaymentConfirmationPayload>(payloadJson, jsonOptions) ?? new()),
                "InvoiceDelivery" => RenderInvoiceDelivery(
                    JsonSerializer.Deserialize<InvoiceDeliveryPayload>(payloadJson, jsonOptions) ?? new()),
                "EnrollmentConfirmation" => RenderEnrollmentConfirmation(
                    JsonSerializer.Deserialize<EnrollmentConfirmationPayload>(payloadJson, jsonOptions) ?? new()),
                "PaymentFailure" => RenderPaymentFailure(
                    JsonSerializer.Deserialize<PaymentFailurePayload>(payloadJson, jsonOptions) ?? new()),
                "RefundNotification" => RenderRefundNotification(
                    JsonSerializer.Deserialize<RefundNotificationPayload>(payloadJson, jsonOptions) ?? new()),
                _ => throw new ArgumentException($"Unknown template key: {templateKey}", nameof(templateKey))
            };
        }

        public RenderedEmail RenderEmailVerification(EmailVerificationPayload payload)
        {
            var subject = "Verify your VDCBD email address";
            var name = Safe(payload.RecipientName, "Learner");

            var html = WrapTemplate(
                heading: "Verify Your Email Address",
                contentHtml: $@"
<p style=""font-size: 15px; line-height: 1.6; color: #334155;"">Hello <strong>{name}</strong>,</p>
<p style=""font-size: 14px; line-height: 1.6; color: #475569;"">
  Welcome to Victory Design &amp; Construction (VDCBD)! Please verify your email address to activate your account and access courses, training materials, and certificates.
</p>
<div style=""text-align: center; margin: 32px 0;"">
  <a href=""{payload.VerificationUrl}"" style=""display: inline-block; background-color: #135C7C; color: #ffffff; padding: 14px 32px; border-radius: 6px; font-weight: 600; text-decoration: none; font-size: 15px;"">Verify Email Address</a>
</div>
<p style=""font-size: 13px; color: #64748b; line-height: 1.5;"">
  Or copy and paste this link into your browser:<br />
  <a href=""{payload.VerificationUrl}"" style=""color: #135C7C; word-break: break-all; font-size: 12px;"">{payload.VerificationUrl}</a>
</p>
<div style=""margin-top: 28px; padding: 14px 18px; background-color: #f1f5f9; border-left: 4px solid #135C7C; border-radius: 4px;"">
  <p style=""font-size: 12px; color: #475569; margin: 0; line-height: 1.5;"">
    <strong>Security Note:</strong> This single-use verification link will expire in {payload.ExpirationHours} hours. If you did not create an account on VDCBD, you can safely ignore this email.
  </p>
</div>"
            );

            var text = $@"Victory Design & Construction (VDCBD)
Verify Your Email Address

Hello {name},

Welcome to VDCBD! Please verify your email address to activate your account.

Verify link: {payload.VerificationUrl}

This link will expire in {payload.ExpirationHours} hours. If you did not create an account, you can safely ignore this message.

Victory Design & Construction (VDCBD)
Support: {_options.FromSupport} | +88 01779481486";

            return new RenderedEmail
            {
                Subject = subject,
                HtmlBody = html,
                TextBody = text,
                SenderEmail = _options.FromAuth,
                SenderName = _options.AuthSenderName
            };
        }

        public RenderedEmail RenderPasswordReset(PasswordResetPayload payload)
        {
            var subject = "Reset your VDCBD password";
            var name = Safe(payload.RecipientName, "Learner");

            var html = WrapTemplate(
                heading: "Password Reset Request",
                contentHtml: $@"
<p style=""font-size: 15px; line-height: 1.6; color: #334155;"">Hello <strong>{name}</strong>,</p>
<p style=""font-size: 14px; line-height: 1.6; color: #475569;"">
  We received a request to reset the password for your VDCBD account. Click the button below to choose a new password.
</p>
<div style=""text-align: center; margin: 32px 0;"">
  <a href=""{payload.ResetUrl}"" style=""display: inline-block; background-color: #135C7C; color: #ffffff; padding: 14px 32px; border-radius: 6px; font-weight: 600; text-decoration: none; font-size: 15px;"">Reset Password</a>
</div>
<p style=""font-size: 13px; color: #64748b; line-height: 1.5;"">
  Or copy and paste this link into your browser:<br />
  <a href=""{payload.ResetUrl}"" style=""color: #135C7C; word-break: break-all; font-size: 12px;"">{payload.ResetUrl}</a>
</p>
<div style=""margin-top: 28px; padding: 14px 18px; background-color: #f1f5f9; border-left: 4px solid #135C7C; border-radius: 4px;"">
  <p style=""font-size: 12px; color: #475569; margin: 0; line-height: 1.5;"">
    <strong>Security Notice:</strong> This single-use link expires in {payload.ExpirationHours} hours. If you did not make this request, someone may have mistyped their email address; your password remains unchanged.
  </p>
</div>"
            );

            var text = $@"Victory Design & Construction (VDCBD)
Reset Your Password

Hello {name},

We received a request to reset your VDCBD password.
Reset link: {payload.ResetUrl}

This link expires in {payload.ExpirationHours} hours. If you did not request this, you can safely ignore this email.

Support: {_options.FromSupport} | +88 01779481486";

            return new RenderedEmail
            {
                Subject = subject,
                HtmlBody = html,
                TextBody = text,
                SenderEmail = _options.FromAuth,
                SenderName = _options.AuthSenderName
            };
        }

        public RenderedEmail RenderLoginNotification(LoginNotificationPayload payload)
        {
            var subject = "New login to your VDCBD account";
            var name = Safe(payload.RecipientName, "Learner");
            var loginTimeFormatted = payload.LoginTimeUtc.ToString("MMMM dd, yyyy 'at' hh:mm tt 'UTC'");
            var ip = Safe(payload.IpAddress, "Not recorded");
            var device = Safe(payload.UserAgent, "Unknown browser/device");

            var html = WrapTemplate(
                heading: "New Login Detected",
                contentHtml: $@"
<p style=""font-size: 15px; line-height: 1.6; color: #334155;"">Hello <strong>{name}</strong>,</p>
<p style=""font-size: 14px; line-height: 1.6; color: #475569;"">
  A new login to your VDCBD account was completed successfully. Here are the details of the session:
</p>
<div style=""background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 18px; margin: 24px 0;"">
  <table role=""presentation"" width=""100%"" style=""font-size: 13px; color: #334155; line-height: 1.8;"">
    <tr>
      <td style=""font-weight: 600; width: 30%; color: #64748b;"">Date &amp; Time:</td>
      <td>{loginTimeFormatted}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">IP Address:</td>
      <td>{ip}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Device / Client:</td>
      <td style=""word-break: break-all;"">{device}</td>
    </tr>
  </table>
</div>
<div style=""margin-top: 24px; padding: 14px 18px; background-color: #fef2f2; border-left: 4px solid #ef4444; border-radius: 4px;"">
  <p style=""font-size: 13px; color: #991b1b; margin: 0 0 8px; font-weight: 600;"">Don't recognize this activity?</p>
  <p style=""font-size: 12px; color: #7f1d1d; margin: 0; line-height: 1.5;"">
    If this wasn't you, please change your password immediately and review your account security settings.
  </p>
</div>"
            );

            var text = $@"Victory Design & Construction (VDCBD)
New Login Detected

Hello {name},

A new login to your VDCBD account was completed successfully.
Date: {loginTimeFormatted}
IP Address: {ip}
Client: {device}

If this wasn't you, please change your password immediately.
Support: {_options.FromSupport} | +88 01779481486";

            return new RenderedEmail
            {
                Subject = subject,
                HtmlBody = html,
                TextBody = text,
                SenderEmail = _options.FromAuth,
                SenderName = _options.AuthSenderName
            };
        }

        public RenderedEmail RenderNewAccountConfirmation(NewAccountPayload payload)
        {
            var subject = "Welcome to VDCBD";
            var name = Safe(payload.RecipientName, "Learner");
            var email = Safe(payload.AccountEmail);

            var verifySection = !payload.IsEmailVerified && !string.IsNullOrWhiteSpace(payload.VerificationUrl)
                ? $@"
<div style=""margin: 24px 0; padding: 16px; background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 6px;"">
  <p style=""font-size: 13px; color: #92400e; margin: 0 0 8px; font-weight: 600;"">Important: Please verify your email address</p>
  <p style=""font-size: 12px; color: #78350f; margin: 0 0 12px; line-height: 1.5;"">
    To unlock full access to course materials, submissions, and course completion certificates, please verify your email address.
  </p>
  <a href=""{payload.VerificationUrl}"" style=""display: inline-block; background-color: #d97706; color: #ffffff; padding: 8px 18px; border-radius: 4px; font-weight: 600; text-decoration: none; font-size: 12px;"">Verify Email</a>
</div>"
                : "";

            var html = WrapTemplate(
                heading: "Welcome to VDCBD!",
                contentHtml: $@"
<p style=""font-size: 15px; line-height: 1.6; color: #334155;"">Hello <strong>{name}</strong>,</p>
<p style=""font-size: 14px; line-height: 1.6; color: #475569;"">
  Thank you for creating an account with Victory Design &amp; Construction (VDCBD). We provide professional engineering and architectural consultancy, along with industry-standard professional training in structural design, BIM, and construction management.
</p>
<div style=""background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 18px; margin: 24px 0;"">
  <table role=""presentation"" width=""100%"" style=""font-size: 13px; color: #334155; line-height: 1.8;"">
    <tr>
      <td style=""font-weight: 600; width: 30%; color: #64748b;"">Account Email:</td>
      <td>{email}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Account Status:</td>
      <td><span style=""color: #16a34a; font-weight: 600;"">{(payload.IsEmailVerified ? "Verified" : "Active")}</span></td>
    </tr>
  </table>
</div>
{verifySection}
<div style=""text-align: center; margin: 32px 0;"">
  <a href=""{payload.LoginUrl}"" style=""display: inline-block; background-color: #135C7C; color: #ffffff; padding: 14px 32px; border-radius: 6px; font-weight: 600; text-decoration: none; font-size: 15px;"">Go to Dashboard</a>
</div>
<p style=""font-size: 13px; color: #64748b; line-height: 1.6;"">
  Explore our professional courses, browse engineering case studies, or reach out to our team if you have any questions.
</p>"
            );

            var text = $@"Victory Design & Construction (VDCBD)
Welcome to VDCBD!

Hello {name},

Thank you for creating an account with Victory Design & Construction (VDCBD).
Account Email: {email}
Login URL: {payload.LoginUrl}

Support: {_options.FromSupport} | +88 01779481486";

            return new RenderedEmail
            {
                Subject = subject,
                HtmlBody = html,
                TextBody = text,
                SenderEmail = _options.FromAuth,
                SenderName = _options.AuthSenderName
            };
        }

        public RenderedEmail RenderPaymentConfirmation(PaymentConfirmationPayload payload)
        {
            var subject = "Payment confirmed — VDCBD";
            var name = Safe(payload.CustomerName, "Student");
            var course = Safe(payload.CourseTitle);
            var dateFormatted = payload.PaymentDateUtc.ToString("MMMM dd, yyyy");
            var amountFormatted = $"{payload.Amount:N2} {payload.Currency}";

            var receiptBtn = !string.IsNullOrWhiteSpace(payload.ReceiptDownloadUrl)
                ? $@"<a href=""{payload.ReceiptDownloadUrl}"" style=""display: inline-block; background-color: #0284c7; color: #ffffff; padding: 12px 24px; border-radius: 6px; font-weight: 600; text-decoration: none; font-size: 14px; margin-left: 12px;"">Download Receipt (PDF)</a>"
                : "";

            var html = WrapTemplate(
                heading: "Payment Confirmed",
                contentHtml: $@"
<p style=""font-size: 15px; line-height: 1.6; color: #334155;"">Hello <strong>{name}</strong>,</p>
<p style=""font-size: 14px; line-height: 1.6; color: #475569;"">
  We have successfully received and confirmed your payment for <strong>{course}</strong>. Your enrollment is now active.
</p>
<div style=""background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 20px; margin: 24px 0;"">
  <table role=""presentation"" width=""100%"" style=""font-size: 13px; color: #334155; line-height: 1.9;"">
    <tr>
      <td style=""font-weight: 600; width: 35%; color: #64748b;"">Course / Service:</td>
      <td style=""font-weight: 600; color: #0f172a;"">{course}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Amount Paid:</td>
      <td style=""font-weight: 700; color: #16a34a; font-size: 15px;"">{amountFormatted}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Transaction ID:</td>
      <td style=""font-family: monospace; font-size: 13px;"">{Safe(payload.TransactionId)}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Payment Method:</td>
      <td>{Safe(payload.PaymentMethod)}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Payment Date:</td>
      <td>{dateFormatted}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Status:</td>
      <td><span style=""color: #16a34a; font-weight: 600;"">Confirmed &amp; Completed</span></td>
    </tr>
  </table>
</div>
<div style=""text-align: center; margin: 32px 0;"">
  <a href=""{payload.DashboardUrl}"" style=""display: inline-block; background-color: #135C7C; color: #ffffff; padding: 14px 28px; border-radius: 6px; font-weight: 600; text-decoration: none; font-size: 14px;"">Go to Course Dashboard</a>
  {receiptBtn}
</div>
<p style=""font-size: 13px; color: #64748b; line-height: 1.6;"">
  Your payment receipt and official invoice are attached to this email or available for download in your dashboard.
</p>"
            );

            var text = $@"Victory Design & Construction (VDCBD)
Payment Confirmed

Hello {name},

We have received and verified your payment.
Course: {course}
Amount: {amountFormatted}
Transaction ID: {payload.TransactionId}
Payment Method: {payload.PaymentMethod}
Date: {dateFormatted}
Status: Completed

Dashboard: {payload.DashboardUrl}
Support: {_options.FromBilling} | +88 01779481486";

            return new RenderedEmail
            {
                Subject = subject,
                HtmlBody = html,
                TextBody = text,
                SenderEmail = _options.FromBilling,
                SenderName = _options.BillingSenderName
            };
        }

        public RenderedEmail RenderInvoiceDelivery(InvoiceDeliveryPayload payload)
        {
            var subject = "Your VDCBD payment receipt";
            var name = Safe(payload.CustomerName, "Customer");
            var course = Safe(payload.CourseTitle);
            var dateFormatted = payload.IssueDateUtc.ToString("MMMM dd, yyyy");
            var amountFormatted = $"{payload.Amount:N2} {payload.Currency}";

            var html = WrapTemplate(
                heading: "Payment Receipt & Invoice",
                contentHtml: $@"
<p style=""font-size: 15px; line-height: 1.6; color: #334155;"">Hello <strong>{name}</strong>,</p>
<p style=""font-size: 14px; line-height: 1.6; color: #475569;"">
  Thank you for your payment. Attached is your official VDCBD payment receipt and tax invoice for record keeping.
</p>
<div style=""background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 20px; margin: 24px 0;"">
  <table role=""presentation"" width=""100%"" style=""font-size: 13px; color: #334155; line-height: 1.9;"">
    <tr>
      <td style=""font-weight: 600; width: 35%; color: #64748b;"">Invoice Number:</td>
      <td style=""font-family: monospace; font-weight: 600; color: #135C7C;"">{Safe(payload.InvoiceNumber)}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Issue Date:</td>
      <td>{dateFormatted}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Description:</td>
      <td style=""font-weight: 600; color: #0f172a;"">{course}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Payment Method:</td>
      <td>{Safe(payload.PaymentMethod)}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Transaction Ref:</td>
      <td style=""font-family: monospace;"">{Safe(payload.TransactionId)}</td>
    </tr>
    <tr style=""border-top: 1px solid #cbd5e1;"">
      <td style=""font-weight: 700; color: #0f172a; padding-top: 8px;"">Total Paid:</td>
      <td style=""font-weight: 700; color: #16a34a; font-size: 16px; padding-top: 8px;"">{amountFormatted}</td>
    </tr>
  </table>
</div>
<div style=""margin: 20px 0; padding: 14px 18px; background-color: #f0fdf4; border-left: 4px solid #16a34a; border-radius: 4px;"">
  <p style=""font-size: 13px; color: #166534; margin: 0; line-height: 1.5;"">
    An official PDF receipt is attached to this email. You can also view and download invoices anytime from your account dashboard.
  </p>
</div>"
            );

            var text = $@"Victory Design & Construction (VDCBD)
Payment Receipt & Invoice

Hello {name},

Invoice Number: {payload.InvoiceNumber}
Issue Date: {dateFormatted}
Description: {course}
Transaction Ref: {payload.TransactionId}
Payment Method: {payload.PaymentMethod}
Total Paid: {amountFormatted}
Status: Paid

An official PDF receipt is attached to this email.
Billing Support: {_options.FromBilling} | +88 01779481486";

            return new RenderedEmail
            {
                Subject = subject,
                HtmlBody = html,
                TextBody = text,
                SenderEmail = _options.FromBilling,
                SenderName = _options.BillingSenderName
            };
        }

        public RenderedEmail RenderEnrollmentConfirmation(EnrollmentConfirmationPayload payload)
        {
            var subject = "You're enrolled in your VDCBD course";
            var name = Safe(payload.StudentName, "Student");
            var course = Safe(payload.CourseTitle);
            var instructor = !string.IsNullOrWhiteSpace(payload.InstructorName) ? Safe(payload.InstructorName) : "VDCBD Engineering Faculty";
            var enrolledDate = payload.EnrolledAtUtc.ToString("MMMM dd, yyyy");
            var priceText = payload.CoursePrice > 0 ? $"{payload.CoursePrice:N2} {payload.Currency}" : "Free Enrollment";

            var html = WrapTemplate(
                heading: "You're Enrolled!",
                contentHtml: $@"
<p style=""font-size: 15px; line-height: 1.6; color: #334155;"">Hello <strong>{name}</strong>,</p>
<p style=""font-size: 14px; line-height: 1.6; color: #475569;"">
  Congratulations! You are officially enrolled in <strong>{course}</strong>. Your learning portal is ready, and you now have full access to lessons, assignments, and curriculum resources.
</p>
<div style=""background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 20px; margin: 24px 0;"">
  <table role=""presentation"" width=""100%"" style=""font-size: 13px; color: #334155; line-height: 1.9;"">
    <tr>
      <td style=""font-weight: 600; width: 35%; color: #64748b;"">Course Title:</td>
      <td style=""font-weight: 600; color: #0f172a;"">{course}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Instructor:</td>
      <td>{instructor}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Enrollment Date:</td>
      <td>{enrolledDate}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Training Access:</td>
      <td><span style=""color: #16a34a; font-weight: 600;"">Active (Full Access)</span></td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Course Fee:</td>
      <td>{priceText}</td>
    </tr>
  </table>
</div>
<div style=""text-align: center; margin: 32px 0;"">
  <a href=""{payload.CourseAccessUrl}"" style=""display: inline-block; background-color: #135C7C; color: #ffffff; padding: 14px 32px; border-radius: 6px; font-weight: 600; text-decoration: none; font-size: 15px;"">Start Learning Now</a>
</div>
<div style=""margin-top: 24px; padding: 14px 18px; background-color: #f1f5f9; border-left: 4px solid #39C2E3; border-radius: 4px;"">
  <p style=""font-size: 12px; color: #475569; margin: 0; line-height: 1.5;"">
    <strong>How to get started:</strong> Log in to your VDCBD student dashboard, click on 'My Courses', and select this training to begin watching video modules and tracking your progress toward your completion certificate.
  </p>
</div>"
            );

            var text = $@"Victory Design & Construction (VDCBD)
Enrollment Confirmed

Hello {name},

Congratulations! You are enrolled in {course}.
Instructor: {instructor}
Enrolled Date: {enrolledDate}
Access: Active (Full Access)

Start learning: {payload.CourseAccessUrl}

Support: {_options.FromNotifications} | +88 01779481486";

            return new RenderedEmail
            {
                Subject = subject,
                HtmlBody = html,
                TextBody = text,
                SenderEmail = _options.FromNotifications,
                SenderName = _options.NotificationsSenderName
            };
        }

        public RenderedEmail RenderPaymentFailure(PaymentFailurePayload payload)
        {
            var subject = "Payment unsuccessful — VDCBD";
            var name = Safe(payload.CustomerName, "Customer");
            var course = Safe(payload.CourseTitle);
            var dateFormatted = payload.FailureDateUtc.ToString("MMMM dd, yyyy");
            var amountFormatted = $"{payload.Amount:N2} {payload.Currency}";
            var tranId = !string.IsNullOrWhiteSpace(payload.TransactionId) ? Safe(payload.TransactionId) : "N/A";

            var retryBtn = !string.IsNullOrWhiteSpace(payload.RetryPaymentUrl)
                ? $@"<div style=""text-align: center; margin: 32px 0;"">
  <a href=""{payload.RetryPaymentUrl}"" style=""display: inline-block; background-color: #135C7C; color: #ffffff; padding: 14px 32px; border-radius: 6px; font-weight: 600; text-decoration: none; font-size: 15px;"">Retry Payment</a>
</div>"
                : "";

            var html = WrapTemplate(
                heading: "Payment Unsuccessful",
                contentHtml: $@"
<p style=""font-size: 15px; line-height: 1.6; color: #334155;"">Hello <strong>{name}</strong>,</p>
<p style=""font-size: 14px; line-height: 1.6; color: #475569;"">
  We were unable to process your recent payment for <strong>{course}</strong>. Your account was not charged or the transaction was cancelled by the payment provider.
</p>
<div style=""background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 20px; margin: 24px 0;"">
  <table role=""presentation"" width=""100%"" style=""font-size: 13px; color: #334155; line-height: 1.9;"">
    <tr>
      <td style=""font-weight: 600; width: 35%; color: #64748b;"">Course / Service:</td>
      <td style=""font-weight: 600; color: #0f172a;"">{course}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Amount:</td>
      <td>{amountFormatted}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Transaction Ref:</td>
      <td style=""font-family: monospace;"">{tranId}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Date:</td>
      <td>{dateFormatted}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Reason:</td>
      <td style=""color: #dc2626;"">{Safe(payload.SafeReason)}</td>
    </tr>
  </table>
</div>
{retryBtn}
<p style=""font-size: 13px; color: #64748b; line-height: 1.6;"">
  If you believe this is an error or your bank account shows a deduction, please contact our support team at <a href=""mailto:{_options.FromBilling}"" style=""color: #135C7C;"">{_options.FromBilling}</a> with your transaction reference.
</p>"
            );

            var text = $@"Victory Design & Construction (VDCBD)
Payment Unsuccessful

Hello {name},

We could not complete your payment for {course}.
Amount: {amountFormatted}
Transaction Ref: {tranId}
Reason: {payload.SafeReason}
Date: {dateFormatted}

Retry payment: {payload.RetryPaymentUrl}
Support: {_options.FromBilling} | +88 01779481486";

            return new RenderedEmail
            {
                Subject = subject,
                HtmlBody = html,
                TextBody = text,
                SenderEmail = _options.FromBilling,
                SenderName = _options.BillingSenderName
            };
        }

        public RenderedEmail RenderRefundNotification(RefundNotificationPayload payload)
        {
            var subject = "Your VDCBD refund has been processed";
            var name = Safe(payload.CustomerName, "Customer");
            var course = Safe(payload.CourseTitle);
            var dateFormatted = payload.RefundDateUtc.ToString("MMMM dd, yyyy");
            var amountFormatted = $"{payload.RefundAmount:N2} {payload.Currency}";

            var html = WrapTemplate(
                heading: "Refund Processed",
                contentHtml: $@"
<p style=""font-size: 15px; line-height: 1.6; color: #334155;"">Hello <strong>{name}</strong>,</p>
<p style=""font-size: 14px; line-height: 1.6; color: #475569;"">
  Your refund request for <strong>{course}</strong> has been successfully processed and confirmed.
</p>
<div style=""background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 20px; margin: 24px 0;"">
  <table role=""presentation"" width=""100%"" style=""font-size: 13px; color: #334155; line-height: 1.9;"">
    <tr>
      <td style=""font-weight: 600; width: 35%; color: #64748b;"">Course / Service:</td>
      <td style=""font-weight: 600; color: #0f172a;"">{course}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Refund Amount:</td>
      <td style=""font-weight: 700; color: #0284c7; font-size: 15px;"">{amountFormatted}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Refund Reference:</td>
      <td style=""font-family: monospace; font-size: 13px;"">{Safe(payload.RefundReferenceId)}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Original Tran ID:</td>
      <td style=""font-family: monospace; font-size: 13px;"">{Safe(payload.OriginalTransactionId)}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Refund Date:</td>
      <td>{dateFormatted}</td>
    </tr>
    <tr>
      <td style=""font-weight: 600; color: #64748b;"">Status:</td>
      <td><span style=""color: #0284c7; font-weight: 600;"">{Safe(payload.Status)}</span></td>
    </tr>
  </table>
</div>
<div style=""margin-top: 24px; padding: 14px 18px; background-color: #f1f5f9; border-left: 4px solid #135C7C; border-radius: 4px;"">
  <p style=""font-size: 12px; color: #475569; margin: 0; line-height: 1.5;"">
    Depending on your payment gateway and issuing bank, the refunded funds will reflect in your account within 3 to 7 business days.
  </p>
</div>"
            );

            var text = $@"Victory Design & Construction (VDCBD)
Refund Processed

Hello {name},

Your refund for {course} has been processed.
Refund Amount: {amountFormatted}
Refund Reference: {payload.RefundReferenceId}
Original Transaction: {payload.OriginalTransactionId}
Date: {dateFormatted}
Status: {payload.Status}

Depending on your bank/gateway, funds reflect within 3 to 7 business days.
Billing Support: {_options.FromBilling} | +88 01779481486";

            return new RenderedEmail
            {
                Subject = subject,
                HtmlBody = html,
                TextBody = text,
                SenderEmail = _options.FromBilling,
                SenderName = _options.BillingSenderName
            };
        }

        private string WrapTemplate(string heading, string contentHtml)
        {
            var year = DateTime.UtcNow.Year;
            return $@"<!DOCTYPE html>
<html lang=""en"">
<head>
  <meta charset=""utf-8"">
  <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"">
  <meta http-equiv=""X-UA-Compatible"" content=""IE=edge"">
  <title>{heading} — VDCBD</title>
</head>
<body style=""font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #334155; margin: 0; padding: 24px;"">
  <table role=""presentation"" width=""100%"" border=""0"" cellspacing=""0"" cellpadding=""0"" style=""max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);"">
    <!-- Header -->
    <tr>
      <td style=""background-color: #135C7C; padding: 22px 32px; text-align: left;"">
        <table role=""presentation"" width=""100%"" border=""0"" cellspacing=""0"" cellpadding=""0"">
          <tr>
            <td style=""width: 50px; vertical-align: middle; padding-right: 14px;"">
              <a href=""https://vdcbd.com"" target=""_blank"" style=""text-decoration: none; display: inline-block;"">
                <img src=""https://vdcbd.com/logo-transparent.png"" alt=""VDCBD Logo"" width=""44"" height=""44"" style=""display: block; border: 0; outline: none; text-decoration: none; border-radius: 6px; background-color: #ffffff; padding: 3px;"" />
              </a>
            </td>
            <td style=""vertical-align: middle;"">
              <h1 style=""color: #ffffff; margin: 0; font-size: 19px; font-weight: 700; letter-spacing: 0.5px; line-height: 1.25;"">VICTORY DESIGN &amp; CONSTRUCTION</h1>
              <p style=""color: #39C2E3; margin: 3px 0 0; font-size: 12px; font-weight: 500; letter-spacing: 0.3px;"">Professional Engineering &amp; Architectural Solutions</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Body -->
    <tr>
      <td style=""padding: 36px 32px;"">
        <h2 style=""color: #0f172a; margin: 0 0 20px; font-size: 20px; font-weight: 700; letter-spacing: -0.2px;"">{heading}</h2>
        {contentHtml}
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style=""background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px 32px; font-size: 12px; color: #64748b; line-height: 1.6;"">
        <p style=""margin: 0 0 6px; font-weight: 600; color: #475569;"">Victory Design &amp; Construction (VDCBD)</p>
        <p style=""margin: 0 0 6px;"">Branches: Cumilla &bull; Dhaka, Bangladesh</p>
        <p style=""margin: 0 0 10px;"">
          Support: <a href=""mailto:{_options.FromSupport}"" style=""color: #135C7C; text-decoration: none;"">{_options.FromSupport}</a> &bull;
          Phone: +88 01779481486 &bull;
          Website: <a href=""https://vdcbd.com"" style=""color: #135C7C; text-decoration: none;"">vdcbd.com</a>
        </p>
        <p style=""margin: 0; font-size: 11px; color: #94a3b8;"">&copy; {year} Victory Design &amp; Construction. All rights reserved.</p>
      </td>
    </tr>
  </table>
</body>
</html>";
        }

        private static string Safe(string? text, string fallback = "")
        {
            return WebUtility.HtmlEncode(string.IsNullOrWhiteSpace(text) ? fallback : text);
        }
    }
}

