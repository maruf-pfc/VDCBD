using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using Moq.Protected;
using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Auth;
using VDCBD.API.DTOs.Email;
using VDCBD.API.Email;
using VDCBD.API.Helpers;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using VDCBD.API.Services;
using Xunit;

namespace VDCBD.Tests
{
    public class TransactionalEmailTests : IDisposable
    {
        private readonly AppDbContext _context;
        private readonly ResendOptions _resendOptions;
        private readonly IOptions<ResendOptions> _optionsWrapper;

        public TransactionalEmailTests()
        {
            var dbOptions = new DbContextOptionsBuilder<AppDbContext>()
                .UseInMemoryDatabase(Guid.NewGuid().ToString())
                .Options;
            _context = new AppDbContext(dbOptions);

            _resendOptions = new ResendOptions
            {
                ApiKey = "re_test_1234567890",
                ApiBaseUrl = "https://api.resend.com",
                WebhookSecret = "whsec_" + Convert.ToBase64String(Encoding.UTF8.GetBytes("test_secret_key_for_svix")),
                FromAuth = "auth@contact.vdcbd.com",
                FromNotifications = "notifications@contact.vdcbd.com",
                FromBilling = "billing@contact.vdcbd.com",
                FromSupport = "support@contact.vdcbd.com"
            };
            _optionsWrapper = Options.Create(_resendOptions);
        }

        public void Dispose()
        {
            _context.Database.EnsureDeleted();
            _context.Dispose();
        }

        [Fact]
        public async Task ResendApiClient_SendEmailAsync_SendsValidPayload_AndReturnsSuccess()
        {
            var mockHandler = new Mock<HttpMessageHandler>();
            mockHandler.Protected()
                .Setup<Task<HttpResponseMessage>>(
                    "SendAsync",
                    ItExpr.IsAny<HttpRequestMessage>(),
                    ItExpr.IsAny<CancellationToken>())
                .ReturnsAsync((HttpRequestMessage req, CancellationToken token) =>
                {
                    Assert.Equal("Bearer", req.Headers.Authorization?.Scheme);
                    Assert.Equal("re_test_1234567890", req.Headers.Authorization?.Parameter);
                    Assert.True(req.Headers.Contains("Idempotency-Key"));

                    var response = new HttpResponseMessage(HttpStatusCode.OK)
                    {
                        Content = new StringContent("{\"id\":\"email_resend_abc123\"}", Encoding.UTF8, "application/json")
                    };
                    return response;
                });

            var httpClient = new HttpClient(mockHandler.Object)
            {
                BaseAddress = new Uri("https://api.resend.com")
            };
            var logger = new Mock<ILogger<ResendApiClient>>().Object;
            var client = new ResendApiClient(httpClient, _optionsWrapper, logger);

            var message = new EmailMessage
            {
                To = "student@example.com",
                Subject = "Verify your VDCBD email address",
                HtmlBody = "<p>Verify link</p>",
                TextBody = "Verify link",
                IdempotencyKey = "idemp_test_123"
            };

            var result = await client.SendEmailAsync(message);

            Assert.True(result.Success);
            Assert.Equal("email_resend_abc123", result.MessageId);
        }

        [Fact]
        public async Task ResendApiClient_SendEmailAsync_ReturnsFailure_OnApiError()
        {
            var mockHandler = new Mock<HttpMessageHandler>();
            mockHandler.Protected()
                .Setup<Task<HttpResponseMessage>>(
                    "SendAsync",
                    ItExpr.IsAny<HttpRequestMessage>(),
                    ItExpr.IsAny<CancellationToken>())
                .ReturnsAsync(new HttpResponseMessage(HttpStatusCode.UnprocessableEntity)
                {
                    Content = new StringContent("{\"statusCode\":422,\"message\":\"Domain not verified\"}", Encoding.UTF8, "application/json")
                });

            var httpClient = new HttpClient(mockHandler.Object)
            {
                BaseAddress = new Uri("https://api.resend.com")
            };
            var logger = new Mock<ILogger<ResendApiClient>>().Object;
            var client = new ResendApiClient(httpClient, _optionsWrapper, logger);

            var message = new EmailMessage
            {
                To = "student@example.com",
                Subject = "Test",
                HtmlBody = "<p>Test</p>"
            };

            var result = await client.SendEmailAsync(message);

            Assert.False(result.Success);
            Assert.Contains("Domain not verified", result.Error);
        }

        [Fact]
        public void EmailTemplateService_AllNineTemplates_RenderValidHtml_AndPlainText()
        {
            var service = new EmailTemplateService(_optionsWrapper);

            // 1. Email Verification
            var verify = service.RenderEmailVerification(new EmailVerificationPayload
            {
                RecipientName = "John Doe <script>alert(1)</script>",
                VerificationUrl = "https://vdcbd.com/auth/verify?token=xyz",
                ExpirationHours = 24
            });
            Assert.Equal("Verify your VDCBD email address", verify.Subject);
            Assert.Contains("#135C7C", verify.HtmlBody);
            Assert.Contains("https://vdcbd.com/logo-transparent.png", verify.HtmlBody);
            Assert.Contains("https://vdcbd.com/auth/verify?token=xyz", verify.HtmlBody);
            Assert.DoesNotContain("<script>", verify.HtmlBody); // XSS protected
            Assert.Contains("John Doe &lt;script&gt;", verify.HtmlBody);
            Assert.NotEmpty(verify.TextBody);

            // 2. Password Reset
            var reset = service.RenderPasswordReset(new PasswordResetPayload
            {
                RecipientName = "Jane Smith",
                ResetUrl = "https://vdcbd.com/auth/reset?token=abc",
                ExpirationHours = 2
            });
            Assert.Equal("Reset your VDCBD password", reset.Subject);
            Assert.Contains("https://vdcbd.com/auth/reset?token=abc", reset.HtmlBody);
            Assert.NotEmpty(reset.TextBody);

            // 3. Login Notification
            var login = service.RenderLoginNotification(new LoginNotificationPayload
            {
                RecipientName = "Jane Smith",
                IpAddress = "103.14.24.5",
                UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
                LoginTimeUtc = DateTime.UtcNow,
                SecuritySettingsUrl = "https://vdcbd.com/dashboard/profile"
            });
            Assert.Equal("New login to your VDCBD account", login.Subject);
            Assert.Contains("103.14.24.5", login.HtmlBody);
            Assert.Contains("Mozilla/5.0", login.HtmlBody);
            Assert.NotEmpty(login.TextBody);

            // 4. New Account Confirmation (Unverified vs Verified)
            var welcome = service.RenderNewAccountConfirmation(new NewAccountPayload
            {
                RecipientName = "Jane Smith",
                AccountEmail = "jane@example.com",
                LoginUrl = "https://vdcbd.com/auth/login",
                IsEmailVerified = false,
                VerificationUrl = "https://vdcbd.com/auth/verify?token=welcome"
            });
            Assert.Equal("Welcome to VDCBD", welcome.Subject);
            Assert.Contains("jane@example.com", welcome.HtmlBody);
            Assert.Contains("Verify Email", welcome.HtmlBody);
            Assert.NotEmpty(welcome.TextBody);

            var welcomeVerified = service.RenderNewAccountConfirmation(new NewAccountPayload
            {
                RecipientName = "Jane Smith",
                AccountEmail = "jane@example.com",
                LoginUrl = "https://vdcbd.com/auth/login",
                IsEmailVerified = true,
                VerificationUrl = null
            });
            Assert.Contains("Verified", welcomeVerified.HtmlBody);
            Assert.DoesNotContain("Important: Please verify your email address", welcomeVerified.HtmlBody);
            Assert.DoesNotContain("Verify Email", welcomeVerified.HtmlBody);

            // 5. Payment Confirmation
            var payment = service.RenderPaymentConfirmation(new PaymentConfirmationPayload
            {
                CustomerName = "Jane Smith",
                CourseTitle = "ETABS & SAFE Structural Mastery",
                Amount = 7500,
                Currency = "BDT",
                TransactionId = "TRX123456",
                PaymentMethod = "bKash",
                PaymentDateUtc = DateTime.UtcNow,
                DashboardUrl = "https://vdcbd.com/dashboard/courses"
            });
            Assert.Equal("Payment confirmed — VDCBD", payment.Subject);
            Assert.Contains("7,500.00 BDT", payment.HtmlBody);
            Assert.Contains("TRX123456", payment.HtmlBody);
            Assert.NotEmpty(payment.TextBody);

            // 6. Invoice Delivery
            var invoice = service.RenderInvoiceDelivery(new InvoiceDeliveryPayload
            {
                CustomerName = "Jane Smith",
                CustomerEmail = "jane@example.com",
                InvoiceNumber = "INV-20261109-1A2B3C4D",
                CourseTitle = "ETABS & SAFE Structural Mastery",
                Amount = 7500,
                Currency = "BDT",
                PaymentMethod = "bKash",
                TransactionId = "TRX123456",
                IssueDateUtc = DateTime.UtcNow
            });
            Assert.Equal("Your VDCBD payment receipt", invoice.Subject);
            Assert.Contains("INV-20261109-1A2B3C4D", invoice.HtmlBody);
            Assert.NotEmpty(invoice.TextBody);

            // 7. Enrollment Confirmation
            var enrollment = service.RenderEnrollmentConfirmation(new EnrollmentConfirmationPayload
            {
                StudentName = "Jane Smith",
                CourseTitle = "ETABS & SAFE Structural Mastery",
                InstructorName = "Engr. Maruf",
                EnrolledAtUtc = DateTime.UtcNow,
                CoursePrice = 7500,
                Currency = "BDT",
                CourseAccessUrl = "https://vdcbd.com/learn/c123"
            });
            Assert.Equal("You're enrolled in your VDCBD course", enrollment.Subject);
            Assert.Contains("Engr. Maruf", enrollment.HtmlBody);
            Assert.Contains("https://vdcbd.com/learn/c123", enrollment.HtmlBody);
            Assert.NotEmpty(enrollment.TextBody);

            // 8. Payment Failure
            var fail = service.RenderPaymentFailure(new PaymentFailurePayload
            {
                CustomerName = "Jane Smith",
                CourseTitle = "ETABS & SAFE Structural Mastery",
                TransactionId = "TRX_FAIL_123",
                Amount = 7500,
                Currency = "BDT",
                FailureDateUtc = DateTime.UtcNow,
                SafeReason = "Card transaction declined by issuer",
                RetryPaymentUrl = "https://vdcbd.com/courses/c123"
            });
            Assert.Equal("Payment unsuccessful — VDCBD", fail.Subject);
            Assert.Contains("Card transaction declined by issuer", fail.HtmlBody);
            Assert.Contains("https://vdcbd.com/courses/c123", fail.HtmlBody);
            Assert.NotEmpty(fail.TextBody);

            // 9. Refund Notification
            var refund = service.RenderRefundNotification(new RefundNotificationPayload
            {
                CustomerName = "Jane Smith",
                CourseTitle = "ETABS & SAFE Structural Mastery",
                OriginalTransactionId = "TRX123456",
                RefundReferenceId = "REF_987654",
                RefundAmount = 7500,
                Currency = "BDT",
                RefundDateUtc = DateTime.UtcNow,
                Status = "Completed"
            });
            Assert.Equal("Your VDCBD refund has been processed", refund.Subject);
            Assert.Contains("REF_987654", refund.HtmlBody);
            Assert.Contains("TRX123456", refund.HtmlBody);
            Assert.NotEmpty(refund.TextBody);
        }

        [Fact]
        public async Task InvoicePdfService_GeneratesValidPdfBytes()
        {
            var pdfService = new InvoicePdfService();

            var user = new ApplicationUser { FullName = "Ahmed Rahman", Email = "ahmed@example.com" };
            var course = new Course { Title = "Revit Architecture & BIM Supervision" };
            var invoice = new InvoiceRecord
            {
                InvoiceNumber = "INV-20261109-TEST01",
                CustomerName = user.FullName,
                CustomerEmail = user.Email,
                CourseTitle = course.Title,
                Amount = 9000,
                Currency = "BDT",
                PaymentMethod = "SSLCommerz",
                TransactionId = "SSL_TRX_999",
                IssueDate = DateTime.UtcNow
            };

            var pdfBytes = await pdfService.GenerateInvoicePdfAsync(invoice, course, user);

            Assert.NotNull(pdfBytes);
            Assert.True(pdfBytes.Length > 500);

            // PDF magic bytes: %PDF (0x25, 0x50, 0x44, 0x46)
            var header = Encoding.ASCII.GetString(pdfBytes.Take(4).ToArray());
            Assert.Equal("%PDF", header);
        }

        [Fact]
        public async Task ResendWebhookHandler_VerifiesSvixSignature_AndUpdatesEmailLog()
        {
            var logger = new Mock<ILogger<ResendWebhookHandler>>().Object;
            var handler = new ResendWebhookHandler(_context, _optionsWrapper, logger);

            var emailLog = new EmailLog
            {
                RecipientEmail = "student@example.com",
                SenderEmail = "billing@contact.vdcbd.com",
                Subject = "Payment Receipt",
                TemplateKey = "InvoiceDelivery",
                EventType = "InvoiceGenerated",
                ResendEmailId = "msg_resend_wh_test",
                DeliveryStatus = "Sent",
                CreatedAt = DateTime.UtcNow
            };
            _context.EmailLogs.Add(emailLog);
            await _context.SaveChangesAsync();

            var payload = new
            {
                type = "email.delivered",
                created_at = DateTime.UtcNow.ToString("O"),
                data = new
                {
                    email_id = "msg_resend_wh_test",
                    to = new[] { "student@example.com" }
                }
            };
            var rawBody = JsonSerializer.Serialize(payload);

            var svixId = "msg_svix_test_01";
            var svixTimestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();

            // Compute valid signature using the secret
            var secretBytes = Convert.FromBase64String(_resendOptions.WebhookSecret[6..]);
            using var hmac = new HMACSHA256(secretBytes);
            var toSign = $"{svixId}.{svixTimestamp}.{rawBody}";
            var sig = Convert.ToBase64String(hmac.ComputeHash(Encoding.UTF8.GetBytes(toSign)));
            var svixSignature = $"v1,{sig}";

            // 1. Verify valid signature
            var isValid = handler.VerifySignature(rawBody, svixId, svixTimestamp, svixSignature);
            Assert.True(isValid);

            // 2. Process webhook event
            var processed = await handler.HandleWebhookEventAsync(rawBody);
            Assert.True(processed);

            var updatedLog = await _context.EmailLogs.FirstOrDefaultAsync(l => l.ResendEmailId == "msg_resend_wh_test");
            Assert.NotNull(updatedLog);
            Assert.Equal("Delivered", updatedLog.DeliveryStatus);
            Assert.NotNull(updatedLog.DeliveredAt);

            // 3. Invalid signature test
            var invalidResult = handler.VerifySignature(rawBody, svixId, svixTimestamp, "v1,bad_sig");
            Assert.False(invalidResult);

            // 4. Expired timestamp test (10 minutes ago)
            var oldTimestamp = (DateTimeOffset.UtcNow.ToUnixTimeSeconds() - 600).ToString();
            var expiredResult = handler.VerifySignature(rawBody, svixId, oldTimestamp, svixSignature);
            Assert.False(expiredResult);
        }

        [Fact]
        public async Task EmailNotificationService_QueuesOutboxItems_AndPreventsDuplicates()
        {
            var templateService = new EmailTemplateService(_optionsWrapper);
            var logger = new Mock<ILogger<EmailNotificationService>>().Object;
            var notificationService = new EmailNotificationService(_context, templateService, _optionsWrapper, logger);

            var user = new ApplicationUser
            {
                Id = "usr_test_1",
                FullName = "Rahim Uddin",
                Email = "rahim@example.com"
            };

            // Queue verification email
            await notificationService.QueueEmailVerificationAsync(user, "test_token_123", "https://vdcbd.com");
            await _context.SaveChangesAsync();

            Assert.Equal(1, await _context.EmailOutboxes.CountAsync());
            var item = await _context.EmailOutboxes.FirstAsync();
            Assert.Equal("EmailVerificationRequested", item.EventType);
            Assert.Equal("rahim@example.com", item.RecipientEmail);
            Assert.Equal(EmailOutboxStatus.Pending, item.Status);

            // Queue again with the exact same token — should be skipped due to idempotency key
            await notificationService.QueueEmailVerificationAsync(user, "test_token_123", "https://vdcbd.com");
            await _context.SaveChangesAsync();

            Assert.Equal(1, await _context.EmailOutboxes.CountAsync());
        }

        [Fact]
        public async Task EmailOutboxBackgroundService_ProcessesPendingBatch_AndUpdatesStatus()
        {
            var mockEmailService = new Mock<IEmailService>();
            mockEmailService
                .Setup(s => s.SendAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(EmailSendResult.Succeeded("resend_outbox_id_999"));

            var templateService = new EmailTemplateService(_optionsWrapper);
            var pdfService = new InvoicePdfService();

            var services = new Microsoft.Extensions.DependencyInjection.ServiceCollection();
            services.AddSingleton(_context);
            services.AddSingleton(mockEmailService.Object);
            services.AddSingleton<IEmailTemplateService>(templateService);
            services.AddSingleton<IInvoicePdfService>(pdfService);
            var serviceProvider = services.BuildServiceProvider();

            var outboxItem = new EmailOutbox
            {
                EventType = "EmailVerificationRequested",
                RecipientEmail = "test@example.com",
                RecipientName = "Test User",
                SenderEmail = "auth@contact.vdcbd.com",
                SenderName = "VDCBD Auth",
                Subject = "Verify your email",
                TemplateKey = "VerifyEmail",
                PayloadJson = JsonSerializer.Serialize(new EmailVerificationPayload
                {
                    RecipientName = "Test User",
                    VerificationUrl = "https://vdcbd.com/auth/verify?token=123"
                }),
                IdempotencyKey = "idemp_test_outbox_batch",
                Status = EmailOutboxStatus.Pending,
                CreatedAt = DateTime.UtcNow
            };
            _context.EmailOutboxes.Add(outboxItem);
            await _context.SaveChangesAsync();

            var logger = new Mock<ILogger<EmailOutboxBackgroundService>>().Object;
            var backgroundWorker = new EmailOutboxBackgroundService(serviceProvider, logger);

            var processed = await backgroundWorker.ProcessPendingBatchAsync(CancellationToken.None);

            Assert.Equal(1, processed);

            var updatedOutbox = await _context.EmailOutboxes.FindAsync(outboxItem.Id);
            Assert.NotNull(updatedOutbox);
            Assert.Equal(EmailOutboxStatus.Sent, updatedOutbox.Status);
            Assert.Equal("resend_outbox_id_999", updatedOutbox.ResendEmailId);

            var log = await _context.EmailLogs.FirstOrDefaultAsync(l => l.ResendEmailId == "resend_outbox_id_999");
            Assert.NotNull(log);
            Assert.Equal("Sent", log.DeliveryStatus);
        }

        [Fact]
        public async Task AuthService_VerifyEmailAsync_ConfirmsEmail_WithValidToken()
        {
            var user = new ApplicationUser
            {
                Id = "usr_verify_1",
                Email = "verify@example.com",
                UserName = "verify@example.com",
                FullName = "Verify User",
                EmailConfirmed = false
            };

            var userStoreMock = new Mock<IUserStore<ApplicationUser>>();
            var userManagerMock = new Mock<UserManager<ApplicationUser>>(
                userStoreMock.Object, null!, null!, null!, null!, null!, null!, null!, null!);

            userManagerMock.Setup(m => m.FindByEmailAsync("verify@example.com"))
                .ReturnsAsync(user);

            userManagerMock.Setup(m => m.ConfirmEmailAsync(user, "valid_token"))
                .ReturnsAsync(IdentityResult.Success)
                .Callback(() => user.EmailConfirmed = true);

            userManagerMock.Setup(m => m.ConfirmEmailAsync(user, "invalid_token"))
                .ReturnsAsync(IdentityResult.Failed(new IdentityError { Description = "Invalid token." }));

            var roleStoreMock = new Mock<IRoleStore<IdentityRole>>();
            var roleManagerMock = new Mock<RoleManager<IdentityRole>>(
                roleStoreMock.Object, null!, null!, null!, null!);

            var configMock = new Mock<IConfiguration>();
            configMock.Setup(c => c["Jwt:Key"]).Returns("ThisIsASecretKeyForTestingPurposesOnly1234567890!");
            configMock.Setup(c => c["Jwt:Issuer"]).Returns("VDCBD");
            configMock.Setup(c => c["Jwt:Audience"]).Returns("VDCBD");
            configMock.Setup(c => c["Jwt:DurationInMinutes"]).Returns("60");

            var jwtHelper = new JwtHelper(configMock.Object);
            var httpClientFactoryMock = new Mock<IHttpClientFactory>();

            var authService = new AuthService(
                userManagerMock.Object,
                roleManagerMock.Object,
                jwtHelper,
                httpClientFactoryMock.Object,
                configMock.Object,
                _context);

            // Valid token
            var success = await authService.VerifyEmailAsync(new VerifyEmailRequestDto
            {
                Email = "verify@example.com",
                Token = "valid_token"
            });
            Assert.True(success);

            // Token with spaces instead of pluses (URL decoding artifact) is recovered
            var spaceUser = new ApplicationUser
            {
                Id = "usr_verify_space",
                Email = "space@example.com",
                UserName = "space@example.com",
                EmailConfirmed = false
            };
            userManagerMock.Setup(m => m.FindByEmailAsync("space@example.com"))
                .ReturnsAsync(spaceUser);
            userManagerMock.Setup(m => m.ConfirmEmailAsync(spaceUser, "token with spaces"))
                .ReturnsAsync(IdentityResult.Failed(new IdentityError { Description = "Invalid token." }));
            userManagerMock.Setup(m => m.ConfirmEmailAsync(spaceUser, "token+with+spaces"))
                .ReturnsAsync(IdentityResult.Success);

            var spaceSuccess = await authService.VerifyEmailAsync(new VerifyEmailRequestDto
            {
                Email = "space@example.com",
                Token = "token with spaces"
            });
            Assert.True(spaceSuccess);

            // Invalid token with an unconfirmed user throws ApiException
            var unconfirmedUser = new ApplicationUser
            {
                Id = "usr_verify_2",
                Email = "unconfirmed@example.com",
                UserName = "unconfirmed@example.com",
                EmailConfirmed = false
            };
            userManagerMock.Setup(m => m.FindByEmailAsync("unconfirmed@example.com"))
                .ReturnsAsync(unconfirmedUser);
            userManagerMock.Setup(m => m.ConfirmEmailAsync(unconfirmedUser, "invalid_token"))
                .ReturnsAsync(IdentityResult.Failed(new IdentityError { Description = "Invalid token." }));

            await Assert.ThrowsAsync<ApiException>(() =>
                authService.VerifyEmailAsync(new VerifyEmailRequestDto
                {
                    Email = "unconfirmed@example.com",
                    Token = "invalid_token"
                }));
        }

        [Fact]
        public async Task PaymentService_ApprovePaymentAsync_QueuesEmailNotifications()
        {
            var user = new ApplicationUser
            {
                Id = "usr_pay_test",
                FullName = "Student User",
                Email = "student@example.com"
            };
            var course = new Course
            {
                Id = Guid.NewGuid(),
                Title = "Building Design Mastery",
                Price = 6000
            };
            var payment = new PaymentRecord
            {
                Id = Guid.NewGuid(),
                UserId = user.Id,
                User = user,
                CourseId = course.Id,
                Course = course,
                Amount = 6000,
                Currency = "BDT",
                Status = "Pending",
                TransactionId = "TRX_MANUAL_123",
                PaymentMethod = "bKash"
            };

            _context.Users.Add(user);
            _context.Courses.Add(course);
            _context.Payments.Add(payment);
            await _context.SaveChangesAsync();

            var userStoreMock = new Mock<IUserStore<ApplicationUser>>();
            var userManagerMock = new Mock<UserManager<ApplicationUser>>(
                userStoreMock.Object, null!, null!, null!, null!, null!, null!, null!, null!);
            userManagerMock.Setup(m => m.FindByIdAsync(user.Id)).ReturnsAsync(user);
            userManagerMock.Setup(m => m.GetRolesAsync(user)).ReturnsAsync(new List<string> { "User" });
            userManagerMock.Setup(m => m.RemoveFromRoleAsync(user, "User")).ReturnsAsync(IdentityResult.Success);
            userManagerMock.Setup(m => m.AddToRoleAsync(user, "Student")).ReturnsAsync(IdentityResult.Success);

            var mockNotificationService = new Mock<IEmailNotificationService>();
            var pdfService = new InvoicePdfService();

            var configMock = new Mock<IConfiguration>();
            configMock.Setup(c => c["Frontend:BaseUrl"]).Returns("https://vdcbd.com");
            configMock.Setup(c => c["Backend:BaseUrl"]).Returns("https://api.vdcbd.com");

            var paymentService = new PaymentService(
                _context,
                userManagerMock.Object,
                configMock.Object,
                new Mock<IHttpClientFactory>().Object,
                null,
                mockNotificationService.Object,
                pdfService);

            var approved = await paymentService.ApprovePaymentAsync(payment.Id);
            Assert.True(approved);

            var updatedPayment = await _context.Payments.FindAsync(payment.Id);
            Assert.NotNull(updatedPayment);
            Assert.Equal("Success", updatedPayment.Status);

            var invoice = await _context.Invoices.FirstOrDefaultAsync(i => i.PaymentId == payment.Id);
            Assert.NotNull(invoice);
            Assert.StartsWith("INV-", invoice.InvoiceNumber);

            // Verify notifications were queued
            mockNotificationService.Verify(n => n.QueuePaymentConfirmationAsync(
                It.Is<PaymentRecord>(p => p.Id == payment.Id),
                It.Is<Course>(c => c.Id == course.Id),
                It.Is<ApplicationUser>(u => u.Id == user.Id),
                It.IsAny<string>(),
                It.IsAny<CancellationToken>()), Times.Once);

            mockNotificationService.Verify(n => n.QueueInvoiceReceiptAsync(
                It.Is<InvoiceRecord>(i => i.PaymentId == payment.Id),
                It.Is<Course>(c => c.Id == course.Id),
                It.Is<ApplicationUser>(u => u.Id == user.Id),
                It.IsAny<string>(),
                It.IsAny<CancellationToken>()), Times.Once);

            mockNotificationService.Verify(n => n.QueueEnrollmentConfirmationAsync(
                It.IsAny<Enrollment>(),
                It.Is<Course>(c => c.Id == course.Id),
                It.Is<ApplicationUser>(u => u.Id == user.Id),
                It.IsAny<string>(),
                It.IsAny<CancellationToken>()), Times.Once);
        }
    }
}
