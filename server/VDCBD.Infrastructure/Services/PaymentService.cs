using VDCBD.API.Common.Exceptions;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Payment;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using System.Globalization;

using Microsoft.Extensions.Caching.Memory;

namespace VDCBD.API.Services
{
    public class PaymentService : IPaymentService
    {
        private readonly AppDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly IConfiguration _configuration;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IHostEnvironment? _environment;
        private readonly IMemoryCache? _cache;
        private readonly IEmailNotificationService? _emailNotificationService;
        private readonly IInvoicePdfService? _invoicePdfService;
        private const string SummaryStatsCacheKey = "admin_payment_summary_stats";

        public PaymentService(
            AppDbContext context, 
            UserManager<ApplicationUser> userManager,
            IConfiguration configuration,
            IHttpClientFactory httpClientFactory,
            IMemoryCache? cache = null,
            IEmailNotificationService? emailNotificationService = null,
            IInvoicePdfService? invoicePdfService = null,
            IHostEnvironment? environment = null)
        {
            _context = context;
            _userManager = userManager;
            _configuration = configuration;
            _httpClientFactory = httpClientFactory;
            _cache = cache;
            _emailNotificationService = emailNotificationService;
            _invoicePdfService = invoicePdfService;
            _environment = environment;
        }

        public void InvalidatePaymentCache()
        {
            _cache?.Remove(SummaryStatsCacheKey);
        }

        public async Task<PaymentResponseDto> RequestEnrollmentAsync(string userId, InitiatePaymentDto request)
        {
            var course = await _context.Courses.FindAsync(request.CourseId);
            if (course == null || !course.IsPublished)
                throw new NotFoundException("Course/Training not found.");

            // Check if already enrolled
            var existingEnrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e => e.UserId == userId && e.CourseId == request.CourseId);

            if (existingEnrollment?.IsActive == true)
                throw new ApiException("You are already enrolled in this training.", 400);

            if (course.Price == 0)
            {
                // Free Course: Auto-approve immediately!
                var freePayment = new PaymentRecord
                {
                    UserId = userId,
                    CourseId = request.CourseId,
                    Amount = 0,
                    Status = "Success",
                    TransactionId = $"FREE_{Guid.NewGuid().ToString("N").Substring(0, 12)}".ToUpper(),
                    PaymentMethod = "Free Enrollment",
                    PhoneNumber = "N/A",
                    CreatedAt = DateTime.UtcNow
                };
                _context.Payments.Add(freePayment);

                var enrollment = await EnsureEnrollmentAsync(userId, request.CourseId);

                await _context.SaveChangesAsync();

                var user = await _userManager.FindByIdAsync(userId);
                if (user != null)
                    await UpgradeUserToStudentRoleAsync(user);

                if (_emailNotificationService != null && user != null)
                {
                    var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";
                    await _emailNotificationService.QueueEnrollmentConfirmationAsync(enrollment, course, user, frontendUrl);
                    await _context.SaveChangesAsync();
                }

                InvalidatePaymentCache();
                return new PaymentResponseDto
                {
                    TransactionId = freePayment.TransactionId,
                    Status = "Success",
                    Message = "You have successfully enrolled in this free training!",
                    IsEnrolled = true
                };
            }

            var method = request.PaymentMethod?.Trim();
            if (method is not ("bKash" or "Nagad" or "Rocket" or "Bank Transfer"))
                throw new ApiException("Select a supported manual payment method.", 400);
            var transactionId = request.TransactionId?.Trim();
            if (string.IsNullOrWhiteSpace(transactionId) || string.IsNullOrWhiteSpace(request.PhoneNumber))
                throw new ApiException("Transaction ID and sender phone number are required.", 400);

            // Check if user already purchased or has a pending payment for this course
            var existingUserPayment = await _context.Payments
                .FirstOrDefaultAsync(p => p.UserId == userId && p.CourseId == request.CourseId && (p.Status == "Success" || p.Status == "Pending"));
            if (existingUserPayment != null)
            {
                if (existingUserPayment.Status == "Success")
                    throw new ApiException("You have already purchased this course.", 400);
                else
                    throw new ApiException("You already have a pending payment verification for this course.", 400);
            }

            // Check if there is an active pending/success payment with this transaction ID
            var existingPayment = await _context.Payments
                .FirstOrDefaultAsync(p => p.TransactionId == transactionId);
            if (existingPayment != null)
                throw new ApiException("This Transaction ID has already been submitted.", 400);

            // Create Payment Record (Status: Pending)
            var payment = new PaymentRecord
            {
                UserId = userId,
                CourseId = request.CourseId,
                Amount = course.Price,
                Status = "Pending",
                TransactionId = transactionId,
                PaymentMethod = method,
                PhoneNumber = request.PhoneNumber.Trim(),
                CreatedAt = DateTime.UtcNow
            };
            _context.Payments.Add(payment);
            await _context.SaveChangesAsync();

            InvalidatePaymentCache();
            return new PaymentResponseDto
            {
                TransactionId = transactionId,
                Status = "Pending",
                Message = "Your enrollment request has been submitted. An administrator will verify your payment shortly.",
                IsEnrolled = false
            };
        }

        public async Task<List<PaymentRecordDetailDto>> GetAllPaymentsAsync()
        {
            var payments = await _context.Payments
                .Include(p => p.User)
                .Include(p => p.Course)
                .OrderByDescending(p => p.CreatedAt)
                .ToListAsync();

            return payments.Select(p => new PaymentRecordDetailDto
            {
                Id = p.Id,
                UserId = p.UserId,
                UserEmail = p.User?.Email ?? string.Empty,
                UserFullName = p.User?.FullName ?? string.Empty,
                CourseId = p.CourseId,
                CourseTitle = p.Course?.Title ?? string.Empty,
                Amount = p.Amount,
                Currency = p.Currency,
                Status = p.Status,
                TransactionId = p.TransactionId,
                PaymentMethod = p.PaymentMethod,
                PhoneNumber = p.PhoneNumber,
                CreatedAt = p.CreatedAt
            }).ToList();
        }

        public async Task<VDCBD.API.Common.PagedResult<PaymentRecordDetailDto>> GetPagedPaymentsAsync(VDCBD.API.Common.PaginationParams pagination)
        {
            var query = _context.Payments
                .AsNoTracking()
                .Include(p => p.User)
                .Include(p => p.Course);

            var totalCount = await query.CountAsync();
            var items = await query
                .OrderByDescending(p => p.CreatedAt)
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .Select(p => new PaymentRecordDetailDto
                {
                    Id = p.Id,
                    UserId = p.UserId,
                    UserEmail = p.User != null ? (p.User.Email ?? string.Empty) : string.Empty,
                    UserFullName = p.User != null ? p.User.FullName : string.Empty,
                    CourseId = p.CourseId,
                    CourseTitle = p.Course != null ? p.Course.Title : string.Empty,
                    Amount = p.Amount,
                    Currency = p.Currency,
                    Status = p.Status,
                    TransactionId = p.TransactionId,
                    PaymentMethod = p.PaymentMethod,
                    PhoneNumber = p.PhoneNumber,
                    CreatedAt = p.CreatedAt
                })
                .ToListAsync();

            return new VDCBD.API.Common.PagedResult<PaymentRecordDetailDto>(items, totalCount, pagination.PageNumber, pagination.PageSize);
        }

        public async Task<VDCBD.API.Common.PagedResult<PaymentRecordDetailDto>> GetFilteredPaymentsAsync(PaymentFilterParams filter)
        {
            var query = _context.Payments
                .AsNoTracking()
                .Include(p => p.User)
                .Include(p => p.Course)
                .AsQueryable();

            // Status filter (normalize Approved, Success, Verified)
            if (!string.IsNullOrWhiteSpace(filter.Status) && !string.Equals(filter.Status, "all", StringComparison.OrdinalIgnoreCase))
            {
                var s = filter.Status.Trim().ToLower();
                if (s == "approved" || s == "success")
                {
                    query = query.Where(p => p.Status == "Success" || p.Status == "Verified" || p.Status == "Approved");
                }
                else if (s == "pending")
                {
                    query = query.Where(p => p.Status == "Pending");
                }
                else if (s == "refunded")
                {
                    query = query.Where(p => p.Status == "Refunded");
                }
                else if (s == "failed")
                {
                    query = query.Where(p => p.Status == "Failed");
                }
                else
                {
                    query = query.Where(p => p.Status.ToLower() == s);
                }
            }

            // Payment Method filter
            if (!string.IsNullOrWhiteSpace(filter.PaymentMethod) && !string.Equals(filter.PaymentMethod, "all", StringComparison.OrdinalIgnoreCase))
            {
                var method = filter.PaymentMethod.Trim().ToLower();
                query = query.Where(p => p.PaymentMethod != null && p.PaymentMethod.ToLower() == method);
            }

            // Course filter
            if (filter.CourseId.HasValue && filter.CourseId != Guid.Empty)
            {
                query = query.Where(p => p.CourseId == filter.CourseId.Value);
            }

            // Date Range
            if (filter.FromDate.HasValue)
            {
                var fromUtc = DateTime.SpecifyKind(filter.FromDate.Value.Date, DateTimeKind.Utc);
                query = query.Where(p => p.CreatedAt >= fromUtc);
            }
            if (filter.ToDate.HasValue)
            {
                var toUtc = DateTime.SpecifyKind(filter.ToDate.Value.Date.AddDays(1).AddTicks(-1), DateTimeKind.Utc);
                query = query.Where(p => p.CreatedAt <= toUtc);
            }

            // Search (student name, email, transaction ID, course title)
            if (!string.IsNullOrWhiteSpace(filter.Search))
            {
                var search = filter.Search.Trim().ToLower();
                query = query.Where(p => 
                    (p.User != null && p.User.FullName != null && p.User.FullName.ToLower().Contains(search)) ||
                    (p.User != null && p.User.Email != null && p.User.Email.ToLower().Contains(search)) ||
                    (p.TransactionId != null && p.TransactionId.ToLower().Contains(search)) ||
                    (p.Course != null && p.Course.Title != null && p.Course.Title.ToLower().Contains(search))
                );
            }

            // Sorting
            query = filter.SortBy switch
            {
                "date_asc" => query.OrderBy(p => p.CreatedAt),
                "amount_desc" => query.OrderByDescending(p => p.Amount),
                "amount_asc" => query.OrderBy(p => p.Amount),
                _ => query.OrderByDescending(p => p.CreatedAt)
            };

            var totalCount = await query.CountAsync();
            var pagedPayments = await query
                .Skip((filter.PageNumber - 1) * filter.PageSize)
                .Take(filter.PageSize)
                .ToListAsync();

            // Batch query for enrollments of these payments
            var userIds = pagedPayments.Select(p => p.UserId).Distinct().ToList();
            var courseIds = pagedPayments.Select(p => p.CourseId).Distinct().ToList();
            var enrollments = await _context.Enrollments
                .AsNoTracking()
                .Where(e => userIds.Contains(e.UserId) && courseIds.Contains(e.CourseId))
                .ToListAsync();

            var enrollmentLookup = enrollments.ToDictionary(e => $"{e.UserId}:::{e.CourseId}");

            var items = pagedPayments.Select(p =>
            {
                enrollmentLookup.TryGetValue($"{p.UserId}:::{p.CourseId}", out var enr);
                return new PaymentRecordDetailDto
                {
                    Id = p.Id,
                    UserId = p.UserId,
                    UserEmail = p.User != null ? (p.User.Email ?? string.Empty) : string.Empty,
                    UserFullName = p.User != null ? p.User.FullName : string.Empty,
                    UserAvatar = p.User?.ProfilePictureUrl,
                    CourseId = p.CourseId,
                    CourseTitle = p.Course != null ? p.Course.Title : string.Empty,
                    CourseDescription = p.Course?.Description,
                    CoursePrice = p.Course?.Price ?? 0,
                    CourseThumbnail = p.Course?.ThumbnailUrl,
                    Amount = p.Amount,
                    Currency = p.Currency,
                    Status = (p.Status == "Success" || p.Status == "Verified") ? "Approved" : p.Status,
                    TransactionId = p.TransactionId,
                    PaymentMethod = p.PaymentMethod,
                    PhoneNumber = p.PhoneNumber,
                    CreatedAt = p.CreatedAt,
                    IsEnrolled = enr != null && enr.IsActive,
                    EnrolledAt = enr?.EnrolledAt,
                    EnrollmentIsActive = enr?.IsActive
                };
            }).ToList();

            return new VDCBD.API.Common.PagedResult<PaymentRecordDetailDto>(items, totalCount, filter.PageNumber, filter.PageSize);
        }

        public async Task<PaymentSummaryStatsDto> GetPaymentSummaryStatsAsync(bool refresh = false)
        {
            if (refresh)
            {
                InvalidatePaymentCache();
            }

            if (_cache != null && _cache.TryGetValue(SummaryStatsCacheKey, out PaymentSummaryStatsDto? cached) && cached != null)
            {
                return cached;
            }

            var now = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc);
            var past30Days = now.AddDays(-30);
            var prev60Days = now.AddDays(-60);
            var startDate = DateTime.SpecifyKind(now.Date.AddDays(-6), DateTimeKind.Utc);

            var allPayments = await _context.Payments
                .AsNoTracking()
                .Select(p => new { p.Status, p.CreatedAt })
                .ToListAsync();

            var totalCount = allPayments.Count;
            var totalThisMonth = allPayments.Count(p => p.CreatedAt >= past30Days);
            var totalPrevMonth = allPayments.Count(p => p.CreatedAt >= prev60Days && p.CreatedAt < past30Days);
            var totalGrowth = CalculateGrowth(totalThisMonth, totalPrevMonth);
            var totalSparkline = BuildSparkline(allPayments.Where(p => p.CreatedAt >= startDate).Select(p => p.CreatedAt).ToList(), startDate, now);

            // Pending
            var pendingPayments = allPayments.Where(p => string.Equals(p.Status, "Pending", StringComparison.OrdinalIgnoreCase)).ToList();
            var pendingCount = pendingPayments.Count;
            var pendingThisMonth = pendingPayments.Count(p => p.CreatedAt >= past30Days);
            var pendingPrevMonth = pendingPayments.Count(p => p.CreatedAt >= prev60Days && p.CreatedAt < past30Days);
            var pendingGrowth = CalculateGrowth(pendingThisMonth, pendingPrevMonth);
            var pendingSparkline = BuildSparkline(pendingPayments.Where(p => p.CreatedAt >= startDate).Select(p => p.CreatedAt).ToList(), startDate, now);

            // Approved (Success, Verified, Approved)
            var approvedPayments = allPayments.Where(p => 
                string.Equals(p.Status, "Success", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(p.Status, "Verified", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(p.Status, "Approved", StringComparison.OrdinalIgnoreCase)).ToList();
            var approvedCount = approvedPayments.Count;
            var approvedThisMonth = approvedPayments.Count(p => p.CreatedAt >= past30Days);
            var approvedPrevMonth = approvedPayments.Count(p => p.CreatedAt >= prev60Days && p.CreatedAt < past30Days);
            var approvedGrowth = CalculateGrowth(approvedThisMonth, approvedPrevMonth);
            var approvedSparkline = BuildSparkline(approvedPayments.Where(p => p.CreatedAt >= startDate).Select(p => p.CreatedAt).ToList(), startDate, now);

            // Refunded
            var refundedPayments = allPayments.Where(p => string.Equals(p.Status, "Refunded", StringComparison.OrdinalIgnoreCase)).ToList();
            var refundedCount = refundedPayments.Count;
            var refundedThisMonth = refundedPayments.Count(p => p.CreatedAt >= past30Days);
            var refundedPrevMonth = refundedPayments.Count(p => p.CreatedAt >= prev60Days && p.CreatedAt < past30Days);
            var refundedGrowth = CalculateGrowth(refundedThisMonth, refundedPrevMonth);
            var refundedSparkline = BuildSparkline(refundedPayments.Where(p => p.CreatedAt >= startDate).Select(p => p.CreatedAt).ToList(), startDate, now);

            var result = new PaymentSummaryStatsDto
            {
                TotalPayments = totalCount,
                TotalGrowthRate = totalGrowth,
                TotalSparkline = totalSparkline,

                PendingPayments = pendingCount,
                PendingGrowthRate = pendingGrowth,
                PendingSparkline = pendingSparkline,

                ApprovedPayments = approvedCount,
                ApprovedGrowthRate = approvedGrowth,
                ApprovedSparkline = approvedSparkline,

                RefundedPayments = refundedCount,
                RefundedGrowthRate = refundedGrowth,
                RefundedSparkline = refundedSparkline
            };

            _cache?.Set(SummaryStatsCacheKey, result, TimeSpan.FromSeconds(60));
            return result;
        }

        private static double? CalculateGrowth(int currentPeriod, int prevPeriod)
        {
            if (prevPeriod > 0)
            {
                return Math.Round(((double)(currentPeriod - prevPeriod) / prevPeriod) * 100, 1);
            }
            return null;
        }

        private static List<int> BuildSparkline(List<DateTime> timestamps, DateTime startDate, DateTime now)
        {
            var groups = timestamps
                .GroupBy(t => t.Date)
                .ToDictionary(g => g.Key, g => g.Count());

            var sparkline = new List<int>();
            for (var d = startDate; d <= now.Date; d = d.AddDays(1))
            {
                groups.TryGetValue(d, out var c);
                sparkline.Add(c);
            }
            return sparkline;
        }

        public async Task<bool> ApprovePaymentAsync(Guid paymentId)
        {
            var payment = await _context.Payments
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.Id == paymentId);

            if (payment == null)
                throw new NotFoundException("Payment record not found.");

            if (payment.Status != "Pending")
                throw new ApiException("Only pending payments can be approved.", 400);
            if (payment.PaymentMethod == "SSLCommerz")
                throw new ApiException("Gateway payments must be verified by SSLCommerz.", 400);

            // 1. Update Payment Status
            payment.Status = "Success";

            // Cancel any sibling duplicate pending payment submissions for this user & course
            var siblingPending = await _context.Payments
                .Where(p => p.Id != paymentId && p.UserId == payment.UserId && p.CourseId == payment.CourseId && p.Status == "Pending")
                .ToListAsync();
            foreach (var sibling in siblingPending)
            {
                sibling.Status = "Cancelled";
            }

            var enrollment = await EnsureEnrollmentAsync(payment.UserId, payment.CourseId);

            var user = payment.User;

            // 4. Create Invoice Record if not exists
            var course = await _context.Courses.FindAsync(payment.CourseId);
            var invoice = await _context.Invoices.FirstOrDefaultAsync(i => i.PaymentId == payment.Id);
            if (invoice == null && user != null && course != null)
            {
                invoice = new InvoiceRecord
                {
                    PaymentId = payment.Id,
                    UserId = payment.UserId,
                    CourseId = payment.CourseId,
                    InvoiceNumber = GenerateInvoiceNumber(payment.Id),
                    CustomerName = user.FullName,
                    CustomerEmail = user.Email ?? string.Empty,
                    CourseTitle = course.Title,
                    Amount = payment.Amount,
                    Currency = payment.Currency,
                    PaymentMethod = payment.PaymentMethod ?? "Direct Verification",
                    TransactionId = payment.TransactionId ?? payment.Id.ToString("N"),
                    Status = "Paid",
                    IssueDate = DateTime.UtcNow,
                    CreatedAt = DateTime.UtcNow
                };
                _context.Invoices.Add(invoice);
            }

            await _context.SaveChangesAsync();

            if (user != null)
                await UpgradeUserToStudentRoleAsync(user);

            // 5. Trigger Transactional Notification Emails
            if (_emailNotificationService != null && user != null && course != null && enrollment != null)
            {
                var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";
                var backendUrl = _configuration["Backend:BaseUrl"] ?? "http://localhost:5237";
                await _emailNotificationService.QueuePaymentConfirmationAsync(payment, course, user, frontendUrl);
                if (invoice != null)
                {
                    await _emailNotificationService.QueueInvoiceReceiptAsync(invoice, course, user, backendUrl);
                }
                await _emailNotificationService.QueueEnrollmentConfirmationAsync(enrollment, course, user, frontendUrl);
                await _context.SaveChangesAsync();
            }

            InvalidatePaymentCache();
            return true;
        }

        public async Task<bool> RefundPaymentAsync(Guid paymentId)
        {
            var payment = await _context.Payments
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.Id == paymentId);

            if (payment == null)
                throw new NotFoundException("Payment record not found.");

            if (payment.Status is not ("Success" or "Verified" or "Approved"))
                throw new ApiException("Only approved payments can be refunded.", 400);

            // 1. Update Payment Status
            payment.Status = "Refunded";

            // 2. Preserve enrollment history and any other successful purchase
            var enrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e => e.UserId == payment.UserId && e.CourseId == payment.CourseId);
            if (enrollment != null && !await _context.Payments.AnyAsync(p =>
                p.Id != payment.Id && p.UserId == payment.UserId && p.CourseId == payment.CourseId &&
                (p.Status == "Success" || p.Status == "Verified" || p.Status == "Approved")))
            {
                enrollment.IsActive = false;
            }
            var invoice = await _context.Invoices.FirstOrDefaultAsync(i => i.PaymentId == payment.Id);
            if (invoice != null) invoice.Status = "Refunded";

            // 3. Create Refund Record
            var refundTranId = $"REF_{Guid.NewGuid().ToString("N")[..10].ToUpperInvariant()}";
            var refund = new RefundRecord
            {
                PaymentId = payment.Id,
                UserId = payment.UserId,
                CourseId = payment.CourseId,
                RefundTransactionId = refundTranId,
                Amount = payment.Amount,
                Currency = payment.Currency,
                Status = "Completed",
                Reason = "Administrator processed refund",
                CreatedAt = DateTime.UtcNow,
                ProcessedAt = DateTime.UtcNow
            };
            _context.Refunds.Add(refund);

            await _context.SaveChangesAsync();

            // 4. Trigger Refund Completed Notification
            var user = payment.User;
            var course = await _context.Courses.FindAsync(payment.CourseId);
            if (_emailNotificationService != null && user != null && course != null)
            {
                await _emailNotificationService.QueueRefundNotificationAsync(refund, payment, course, user);
                await _context.SaveChangesAsync();
            }

            InvalidatePaymentCache();
            return true;
        }

        private (string StoreId, string StorePassword, string BaseUrl) GetGatewaySettings()
        {
            var section = _configuration.GetSection("SSLCommerz");
            var storeId = section["StoreId"];
            var storePassword = section["StorePassword"];
            var baseUrl = section["BaseUrl"]?.TrimEnd('/');
            if (string.IsNullOrWhiteSpace(storeId) || string.IsNullOrWhiteSpace(storePassword) ||
                !Uri.TryCreate(baseUrl, UriKind.Absolute, out var endpoint) ||
                endpoint.Scheme != Uri.UriSchemeHttps || !endpoint.IsDefaultPort ||
                endpoint.AbsolutePath != "/" || endpoint.Query.Length != 0 ||
                endpoint.Fragment.Length != 0 || endpoint.UserInfo.Length != 0 ||
                (endpoint.Host != "sandbox.sslcommerz.com" && endpoint.Host != "securepay.sslcommerz.com"))
                throw new ApiException("Online payment gateway is not configured.", 503);

            if (_environment?.IsProduction() == true &&
                (endpoint.Host == "sandbox.sslcommerz.com" || storeId == "testbox" || storePassword == "qwerty") &&
                !section.GetValue<bool>("AllowSandboxInProduction"))
                throw new ApiException("Online payment is unavailable until live gateway credentials are configured.", 503);

            return (storeId, storePassword, baseUrl!);
        }

        public async Task<PaymentResponseDto> InitiateSSLCommerzPaymentAsync(string userId, Guid courseId, string backendBaseUrl)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                throw new NotFoundException("User not found.");

            var course = await _context.Courses.FindAsync(courseId);
            if (course == null || !course.IsPublished)
                throw new NotFoundException("Course/Training not found.");

            if (course.Price == 0)
                throw new ApiException("Free courses cannot be purchased via SSLCommerz.", 400);

            // Check if already enrolled
            var existingEnrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e => e.UserId == userId && e.CourseId == courseId);

            if (existingEnrollment?.IsActive == true)
                throw new ApiException("You are already enrolled in this training.", 400);

            // A configured callback origin takes precedence over the incoming request host.
            var (storeId, storePassword, baseUrl) = GetGatewaySettings();
            backendBaseUrl = (_configuration["Backend:BaseUrl"] ?? backendBaseUrl).TrimEnd('/');
            if (_environment?.IsProduction() == true &&
                (!Uri.TryCreate(_configuration["Backend:BaseUrl"], UriKind.Absolute, out var callbackOrigin) ||
                 callbackOrigin.Scheme != Uri.UriSchemeHttps || callbackOrigin.IsLoopback ||
                 callbackOrigin.UserInfo.Length != 0 || callbackOrigin.Query.Length != 0 ||
                 callbackOrigin.Fragment.Length != 0))
                throw new ApiException("Online payment callback origin is not configured.", 503);

            // Generate unique transaction ID
            var tranId = $"VDCBD_{Guid.NewGuid().ToString("N").Substring(0, 12)}".ToUpper();

            // Create pending payment record
            var payment = new PaymentRecord
            {
                UserId = userId,
                CourseId = courseId,
                Amount = course.Price,
                Currency = "BDT",
                Status = "Pending",
                TransactionId = tranId,
                PaymentMethod = "SSLCommerz",
                PhoneNumber = user.PhoneNumber ?? "",
                CreatedAt = DateTime.UtcNow
            };
            _context.Payments.Add(payment);
            await _context.SaveChangesAsync();

            // Define callback URLs targeting the backend controller endpoints
            var successUrl = $"{backendBaseUrl}/api/payment/sslcommerz/callback?status=success";
            var failUrl = $"{backendBaseUrl}/api/payment/sslcommerz/callback?status=fail";
            var cancelUrl = $"{backendBaseUrl}/api/payment/sslcommerz/callback?status=cancel";
            var ipnUrl = $"{backendBaseUrl}/api/payment/sslcommerz/ipn";

            // Prepare HTTP request to SSLCommerz Session API
            var values = new Dictionary<string, string>
            {
                { "store_id", storeId },
                { "store_passwd", storePassword },
                { "total_amount", course.Price.ToString("F2", CultureInfo.InvariantCulture) },
                { "currency", "BDT" },
                { "tran_id", tranId },
                { "success_url", successUrl },
                { "fail_url", failUrl },
                { "cancel_url", cancelUrl },
                { "ipn_url", ipnUrl },
                { "cus_name", user.FullName ?? "Student" },
                { "cus_email", user.Email ?? "student@vdcbd.com" },
                { "cus_add1", "Dhaka" },
                { "cus_city", "Dhaka" },
                { "cus_state", "Dhaka" },
                { "cus_postcode", "1000" },
                { "cus_country", "Bangladesh" },
                { "cus_phone", user.PhoneNumber ?? "01700000000" },
                { "shipping_method", "NO" },
                { "product_name", course.Title },
                { "product_category", "Education" },
                { "product_profile", "non-physical-goods" }
            };

            var client = _httpClientFactory.CreateClient();
            var content = new FormUrlEncodedContent(values);
            
            var response = await client.PostAsync($"{baseUrl}/gwprocess/v4/api.php", content);
            if (!response.IsSuccessStatusCode)
            {
                throw new ApiException("Failed to communicate with SSLCommerz gateway.", 502);
            }

            var responseString = await response.Content.ReadAsStringAsync();
            var sslRes = System.Text.Json.JsonSerializer.Deserialize<SSLCommerzSessionResponse>(responseString, new System.Text.Json.JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (sslRes == null || sslRes.Status != "SUCCESS" || string.IsNullOrEmpty(sslRes.GatewayPageURL))
            {
                var errorMsg = sslRes?.Failedreason ?? "Session creation failed.";
                throw new ApiException($"SSLCommerz integration error: {errorMsg}", 400);
            }

            return new PaymentResponseDto
            {
                TransactionId = tranId,
                Status = "Pending",
                Message = "Redirecting to payment gateway...",
                IsEnrolled = false,
                GatewayPageURL = sslRes.GatewayPageURL
            };
        }

        public async Task<string> HandleSSLCommerzCallbackAsync(string tranId, string valId, string status)
        {
            var frontendSection = _configuration.GetSection("Frontend");
            var frontendUrl = (frontendSection["BaseUrl"] ?? "http://localhost:3000").TrimEnd('/');
            
            var successTemplate = frontendSection["PaymentSuccessPath"] ?? "dashboard?payment=success&tranId={tranId}";
            var failTemplate = frontendSection["PaymentFailPath"] ?? "payment/failed?reason={reason}";
            var cancelTemplate = frontendSection["PaymentCancelPath"] ?? "payment/failed?reason={reason}";

            var payment = await _context.Payments
                .Include(p => p.User)
                .FirstOrDefaultAsync(p => p.TransactionId == tranId);

            if (payment == null || payment.PaymentMethod != "SSLCommerz")
            {
                return $"{frontendUrl}/{failTemplate.Replace("{reason}", Uri.EscapeDataString("Transaction not found."))}";
            }

            if (payment.Status is "Success" or "Verified" or "Approved")
                return $"{frontendUrl}/{successTemplate.Replace("{tranId}", Uri.EscapeDataString(tranId))}";

            if (payment.Status == "Refunded")
                return $"{frontendUrl}/{failTemplate.Replace("{reason}", Uri.EscapeDataString("Payment has been refunded."))}";

            if (status == "fail" || status == "cancel")
            {
                // Browser callback status is untrusted; only gateway validation can change payment state.
                var template = status == "cancel" ? cancelTemplate : failTemplate;
                var reason = status == "cancel" ? "Payment was cancelled." : "Payment was failed by gateway.";
                return $"{frontendUrl}/{template.Replace("{reason}", Uri.EscapeDataString(reason))}";
            }

            if (string.IsNullOrWhiteSpace(valId))
                return $"{frontendUrl}/{failTemplate.Replace("{reason}", Uri.EscapeDataString("Missing gateway validation ID."))}";

            // Success callback: validate the transaction using order validation API
            var (storeId, storePassword, baseUrl) = GetGatewaySettings();

            var validationUrl = $"{baseUrl}/validator/api/validationserverAPI.php?val_id={Uri.EscapeDataString(valId)}&store_id={Uri.EscapeDataString(storeId)}&store_passwd={Uri.EscapeDataString(storePassword)}&format=json";

            var client = _httpClientFactory.CreateClient();
            var response = await client.GetAsync(validationUrl);
            if (!response.IsSuccessStatusCode)
            {
                return $"{frontendUrl}/{failTemplate.Replace("{reason}", Uri.EscapeDataString("Failed to validate payment with gateway."))}";
            }

            var responseString = await response.Content.ReadAsStringAsync();
            var valRes = System.Text.Json.JsonSerializer.Deserialize<SSLCommerzValidationResponse>(responseString, new System.Text.Json.JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (valRes == null || (valRes.Status != "VALID" && valRes.Status != "VALIDATED"))
            {
                return $"{frontendUrl}/{failTemplate.Replace("{reason}", Uri.EscapeDataString("Gateway marked payment as invalid."))}";
            }

            if (!decimal.TryParse(valRes.Amount, NumberStyles.Number, CultureInfo.InvariantCulture, out var validatedAmount) ||
                validatedAmount != payment.Amount ||
                !string.Equals(valRes.Currency, payment.Currency, StringComparison.OrdinalIgnoreCase) ||
                !string.Equals(valRes.Tran_id, payment.TransactionId, StringComparison.OrdinalIgnoreCase))
            {
                return $"{frontendUrl}/{failTemplate.Replace("{reason}", Uri.EscapeDataString("Gateway payment details did not match the order."))}";
            }

            // Payment is valid! Let's enroll the student!
            if (payment.Status != "Success")
            {
                payment.Status = "Success";
                payment.PaymentMethod = "SSLCommerz";

                var enrollment = await EnsureEnrollmentAsync(payment.UserId, payment.CourseId);

                var user = payment.User;

                var course = await _context.Courses.FindAsync(payment.CourseId);
                var invoice = await _context.Invoices.FirstOrDefaultAsync(i => i.PaymentId == payment.Id);
                if (invoice == null && user != null && course != null)
                {
                    invoice = new InvoiceRecord
                    {
                        PaymentId = payment.Id,
                        UserId = payment.UserId,
                        CourseId = payment.CourseId,
                        InvoiceNumber = GenerateInvoiceNumber(payment.Id),
                        CustomerName = user.FullName,
                        CustomerEmail = user.Email ?? string.Empty,
                        CourseTitle = course.Title,
                        Amount = payment.Amount,
                        Currency = payment.Currency,
                        PaymentMethod = "SSLCommerz",
                        TransactionId = payment.TransactionId ?? tranId,
                        Status = "Paid",
                        IssueDate = DateTime.UtcNow,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.Invoices.Add(invoice);
                }

                await _context.SaveChangesAsync();

                if (user != null)
                    await UpgradeUserToStudentRoleAsync(user);

                if (_emailNotificationService != null && user != null && course != null && enrollment != null)
                {
                    var backendUrl = _configuration["Backend:BaseUrl"] ?? "http://localhost:5237";
                    await _emailNotificationService.QueuePaymentConfirmationAsync(payment, course, user, frontendUrl);
                    if (invoice != null)
                    {
                        await _emailNotificationService.QueueInvoiceReceiptAsync(invoice, course, user, backendUrl);
                    }
                    await _emailNotificationService.QueueEnrollmentConfirmationAsync(enrollment, course, user, frontendUrl);
                    await _context.SaveChangesAsync();
                }
            }

            InvalidatePaymentCache();
            return $"{frontendUrl}/{successTemplate.Replace("{tranId}", Uri.EscapeDataString(tranId))}";
        }

        public async Task<(byte[] PdfBytes, string FileName)> GetInvoicePdfAsync(Guid paymentId, string userId, bool isAdmin)
        {
            var payment = await _context.Payments
                .Include(p => p.User)
                .Include(p => p.Course)
                .FirstOrDefaultAsync(p => p.Id == paymentId);

            if (payment == null)
                throw new NotFoundException("Payment record not found.");

            if (!isAdmin && payment.UserId != userId)
                throw new ApiException("You are not authorized to view this invoice.", 403);

            if (payment.Status is not ("Success" or "Verified" or "Approved" or "Refunded"))
                throw new ApiException("An invoice is only available for verified or refunded payments.", 400);

            var user = payment.User ?? await _userManager.FindByIdAsync(payment.UserId);
            var course = payment.Course ?? await _context.Courses.FindAsync(payment.CourseId);

            if (user == null || course == null)
                throw new ApiException("Associated user or course data not found.", 404);

            var invoice = await _context.Invoices
                .FirstOrDefaultAsync(i => i.PaymentId == paymentId);

            if (invoice == null)
            {
                invoice = new InvoiceRecord
                {
                    PaymentId = payment.Id,
                    UserId = payment.UserId,
                    CourseId = payment.CourseId,
                    InvoiceNumber = GenerateInvoiceNumber(payment.Id),
                    CustomerName = user.FullName,
                    CustomerEmail = user.Email ?? string.Empty,
                    CourseTitle = course.Title,
                    Amount = payment.Amount,
                    Currency = payment.Currency,
                    PaymentMethod = payment.PaymentMethod ?? "Online",
                    TransactionId = payment.TransactionId ?? payment.Id.ToString("N"),
                    Status = payment.Status,
                    IssueDate = payment.CreatedAt,
                    CreatedAt = DateTime.UtcNow
                };
                _context.Invoices.Add(invoice);
                await _context.SaveChangesAsync();
            }

            if (_invoicePdfService == null)
                throw new ApiException("Invoice PDF generator is not available.", 500);

            var pdf = await _invoicePdfService.GenerateInvoicePdfAsync(invoice, course, user);
            return (pdf, $"receipt-{invoice.InvoiceNumber}.pdf");
        }

        private static string GenerateInvoiceNumber(Guid paymentId)
        {
            var datePart = DateTime.UtcNow.ToString("yyyyMMdd");
            var idPart = paymentId.ToString("N")[..8].ToUpperInvariant();
            return $"INV-{datePart}-{idPart}";
        }

        private async Task<Enrollment> EnsureEnrollmentAsync(string userId, Guid courseId)
        {
            var enrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e => e.UserId == userId && e.CourseId == courseId);

            if (enrollment == null)
            {
                enrollment = new Enrollment
                {
                    UserId = userId,
                    CourseId = courseId,
                    EnrolledAt = DateTime.UtcNow,
                    IsActive = true
                };
                _context.Enrollments.Add(enrollment);
                return enrollment;
            }

            if (!enrollment.IsActive)
            {
                enrollment.IsActive = true;
                enrollment.EnrolledAt = DateTime.UtcNow;
            }
            return enrollment;
        }

        /// <summary>
        /// Upgrades a user's role to "Student" if they do not already hold a Student or Admin role.
        /// Handles both the Identity role table and the denormalized <see cref="ApplicationUser.Role"/> property.
        /// </summary>
        private async Task UpgradeUserToStudentRoleAsync(ApplicationUser user)
        {
            var roles = await _userManager.GetRolesAsync(user);

            // Already a Student or Admin — nothing to do
            if (roles.Contains("Student") || roles.Contains("Admin"))
                return;

            user.Role = "Student";
            await _userManager.UpdateAsync(user);

            if (roles.Contains("User"))
                await _userManager.RemoveFromRoleAsync(user, "User");

            await _userManager.AddToRoleAsync(user, "Student");
        }
    }
}
