using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Dashboard;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Services
{
    public class DashboardService : IDashboardService
    {
        private readonly AppDbContext _context;
        private readonly IMemoryCache? _cache;
        private const string SummaryCacheKey = "admin_dashboard_summary";

        public DashboardService(AppDbContext context, IMemoryCache? cache = null)
        {
            _context = context;
            _cache = cache;
        }

        public void InvalidateSummaryCache()
        {
            _cache?.Remove(SummaryCacheKey);
            _cache?.Remove("admin_dashboard_registrations_7");
            _cache?.Remove("admin_dashboard_registrations_30");
            _cache?.Remove("admin_dashboard_registrations_90");
            _cache?.Remove("admin_dashboard_enrollments_7");
            _cache?.Remove("admin_dashboard_enrollments_30");
            _cache?.Remove("admin_dashboard_enrollments_90");
        }

        public async Task<AdminDashboardSummaryDto> GetSummaryAsync()
        {
            if (_cache != null && _cache.TryGetValue(SummaryCacheKey, out AdminDashboardSummaryDto? cachedSummary) && cachedSummary != null)
            {
                return cachedSummary;
            }

            var now = DateTime.UtcNow;
            var past30Days = now.AddDays(-30);
            var prev60Days = now.AddDays(-60);
            var past30DaysOffset = DateTimeOffset.UtcNow.AddDays(-30);
            var prev60DaysOffset = DateTimeOffset.UtcNow.AddDays(-60);
            var startDate = DateTime.SpecifyKind(now.Date.AddDays(-6), DateTimeKind.Utc);
            var startDateOffset = new DateTimeOffset(startDate, TimeSpan.Zero);

            // 1. Users (Total lifetime + 60-day timestamps for growth & sparkline)
            var totalUsers = await _context.Users.CountAsync();
            var userDates = await _context.Users
                .AsNoTracking()
                .Where(u => u.CreatedAt >= prev60Days)
                .Select(u => u.CreatedAt)
                .ToListAsync();

            var usersThisMonth = userDates.Count(d => d >= past30Days);
            var usersPrevMonth = userDates.Count(d => d >= prev60Days && d < past30Days);
            var userGrowth = CalculateGrowth(usersThisMonth, usersPrevMonth);
            var userTimestamps = userDates.Where(d => d >= startDate).ToList();

            // 2. Courses
            var totalCourses = await _context.Courses.CountAsync();
            var courseDates = await _context.Courses
                .AsNoTracking()
                .Where(c => c.CreatedAt >= prev60DaysOffset)
                .Select(c => c.CreatedAt)
                .ToListAsync();

            var coursesThisMonth = courseDates.Count(d => d >= past30DaysOffset);
            var coursesPrevMonth = courseDates.Count(d => d >= prev60DaysOffset && d < past30DaysOffset);
            var courseGrowth = CalculateGrowth(coursesThisMonth, coursesPrevMonth);
            var courseTimestamps = courseDates
                .Where(d => d >= startDateOffset)
                .Select(dto => dto.UtcDateTime)
                .ToList();

            // 3. Enrollments
            var totalEnrollments = await _context.Enrollments.CountAsync();
            var enrollmentDates = await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.EnrolledAt >= prev60Days)
                .Select(e => e.EnrolledAt)
                .ToListAsync();

            var enrollmentsThisMonth = enrollmentDates.Count(d => d >= past30Days);
            var enrollmentsPrevMonth = enrollmentDates.Count(d => d >= prev60Days && d < past30Days);
            var enrollmentGrowth = CalculateGrowth(enrollmentsThisMonth, enrollmentsPrevMonth);
            var enrollmentTimestamps = enrollmentDates.Where(d => d >= startDate).ToList();

            // 4. Seminars
            var upcomingSeminarsCount = await _context.Seminars
                .CountAsync(s => s.IsActive && (s.ScheduledAt == null || s.ScheduledAt >= now));
            var seminarDates = await _context.Seminars
                .AsNoTracking()
                .Where(s => s.CreatedAt >= prev60Days)
                .Select(s => s.CreatedAt)
                .ToListAsync();

            var seminarsThisMonth = seminarDates.Count(d => d >= past30Days);
            var seminarsPrevMonth = seminarDates.Count(d => d >= prev60Days && d < past30Days);
            var seminarGrowth = CalculateGrowth(seminarsThisMonth, seminarsPrevMonth);
            var seminarTimestamps = seminarDates.Where(d => d >= startDate).ToList();

            // 5. Blog Posts
            var totalBlogPosts = await _context.BlogPosts.CountAsync();
            var blogDates = await _context.BlogPosts
                .AsNoTracking()
                .Where(b => b.CreatedAt >= prev60Days)
                .Select(b => b.CreatedAt)
                .ToListAsync();

            var blogsThisMonth = blogDates.Count(d => d >= past30Days);
            var blogsPrevMonth = blogDates.Count(d => d >= prev60Days && d < past30Days);
            var blogGrowth = CalculateGrowth(blogsThisMonth, blogsPrevMonth);
            var blogTimestamps = blogDates.Where(d => d >= startDate).ToList();

            var userSparkline = BuildSparkline(userTimestamps, startDate, now);
            var courseSparkline = BuildSparkline(courseTimestamps, startDate, now);
            var enrollmentSparkline = BuildSparkline(enrollmentTimestamps, startDate, now);
            var seminarSparkline = BuildSparkline(seminarTimestamps, startDate, now);
            var blogSparkline = BuildSparkline(blogTimestamps, startDate, now);

            // Recent Enrollments (latest 5)
            var recentEnrollments = await _context.Enrollments
                .AsNoTracking()
                .Include(e => e.User)
                .Include(e => e.Course)
                .OrderByDescending(e => e.EnrolledAt)
                .Take(5)
                .Select(e => new DashboardEnrollmentDto
                {
                    Id = e.Id,
                    StudentId = e.UserId,
                    StudentName = e.User != null ? e.User.FullName : "Student",
                    StudentAvatar = e.User != null ? e.User.ProfilePictureUrl : null,
                    CourseId = e.CourseId,
                    CourseTitle = e.Course != null ? e.Course.Title : "Course",
                    EnrolledAt = e.EnrolledAt,
                    IsActive = e.IsActive
                })
                .ToListAsync();

            // Recent Payments (latest 5)
            var recentPayments = await _context.Payments
                .AsNoTracking()
                .Include(p => p.User)
                .Include(p => p.Course)
                .OrderByDescending(p => p.CreatedAt)
                .Take(5)
                .Select(p => new DashboardPaymentDto
                {
                    Id = p.Id,
                    CustomerName = p.User != null ? p.User.FullName : "Customer",
                    CourseTitle = p.Course != null ? p.Course.Title : "Course Enrollment",
                    Amount = p.Amount,
                    Currency = p.Currency ?? "BDT",
                    Status = p.Status ?? "Verified",
                    PaymentMethod = p.PaymentMethod,
                    TransactionId = p.TransactionId,
                    CreatedAt = p.CreatedAt
                })
                .ToListAsync();

            // Upcoming Seminars (next 3, falling back to latest active if upcoming not scheduled in future)
            var upcomingSeminars = await _context.Seminars
                .AsNoTracking()
                .Where(s => s.IsActive && (s.ScheduledAt == null || s.ScheduledAt >= now))
                .OrderBy(s => s.ScheduledAt ?? DateTime.MaxValue)
                .ThenBy(s => s.DisplayOrder)
                .Take(3)
                .Select(s => new DashboardSeminarDto
                {
                    Id = s.Id,
                    Title = s.Title,
                    DateText = s.DateText,
                    TimeText = s.TimeText,
                    ScheduledAt = s.ScheduledAt,
                    Location = s.Location ?? "ONLINE",
                    ImageUrl = null,
                    IsFree = s.IsFree,
                    FormUrl = s.FormUrl
                })
                .ToListAsync();

            if (upcomingSeminars.Count == 0)
            {
                upcomingSeminars = await _context.Seminars
                    .AsNoTracking()
                    .Where(s => s.IsActive)
                    .OrderByDescending(s => s.ScheduledAt ?? s.CreatedAt)
                    .Take(3)
                    .Select(s => new DashboardSeminarDto
                    {
                        Id = s.Id,
                        Title = s.Title,
                        DateText = s.DateText,
                        TimeText = s.TimeText,
                        ScheduledAt = s.ScheduledAt,
                        Location = s.Location ?? "ONLINE",
                        ImageUrl = null,
                        IsFree = s.IsFree,
                        FormUrl = s.FormUrl
                    })
                    .ToListAsync();
            }

            var summary = new AdminDashboardSummaryDto
            {
                TotalUsers = totalUsers,
                UserGrowthRate = userGrowth,
                UserSparkline = userSparkline,

                TotalCourses = totalCourses,
                CourseGrowthRate = courseGrowth,
                CourseSparkline = courseSparkline,

                TotalEnrollments = totalEnrollments,
                EnrollmentGrowthRate = enrollmentGrowth,
                EnrollmentSparkline = enrollmentSparkline,

                UpcomingSeminarsCount = upcomingSeminarsCount,
                SeminarGrowthRate = seminarGrowth,
                SeminarSparkline = seminarSparkline,

                TotalBlogPosts = totalBlogPosts,
                BlogGrowthRate = blogGrowth,
                BlogSparkline = blogSparkline,

                RecentEnrollments = recentEnrollments,
                RecentPayments = recentPayments,
                UpcomingSeminars = upcomingSeminars
            };

            _cache?.Set(SummaryCacheKey, summary, TimeSpan.FromSeconds(60));

            return summary;
        }

        public async Task<List<RegistrationAnalyticsDto>> GetRegistrationAnalyticsAsync(int days = 30)
        {
            var clampedDays = Math.Clamp(days, 7, 90);
            var cacheKey = $"admin_dashboard_registrations_{clampedDays}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out List<RegistrationAnalyticsDto>? cached) && cached != null)
            {
                return cached;
            }

            var now = DateTime.SpecifyKind(DateTime.UtcNow.Date, DateTimeKind.Utc);
            var startDate = now.AddDays(-clampedDays + 1);

            var userDates = (await _context.Users
                .AsNoTracking()
                .Where(u => u.CreatedAt >= startDate)
                .Select(u => u.CreatedAt)
                .ToListAsync())
                .Select(dt => dt.Date)
                .ToList();

            var dateGroups = userDates
                .GroupBy(d => d)
                .ToDictionary(g => g.Key, g => g.Count());

            var result = new List<RegistrationAnalyticsDto>();
            for (var d = startDate; d <= now; d = d.AddDays(1))
            {
                dateGroups.TryGetValue(d, out var count);
                result.Add(new RegistrationAnalyticsDto
                {
                    Date = d.ToString("MMM dd", CultureInfo.InvariantCulture),
                    DateIso = d.ToString("yyyy-MM-dd"),
                    Count = count
                });
            }

            _cache?.Set(cacheKey, result, TimeSpan.FromSeconds(60));

            return result;
        }

        public async Task<List<RegistrationAnalyticsDto>> GetEnrollmentAnalyticsAsync(int days = 30)
        {
            var clampedDays = Math.Clamp(days, 7, 90);
            var cacheKey = $"admin_dashboard_enrollments_{clampedDays}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out List<RegistrationAnalyticsDto>? cached) && cached != null)
            {
                return cached;
            }

            var now = DateTime.SpecifyKind(DateTime.UtcNow.Date, DateTimeKind.Utc);
            var startDate = now.AddDays(-clampedDays + 1);

            var enrollmentDates = (await _context.Enrollments
                .AsNoTracking()
                .Where(e => e.EnrolledAt >= startDate)
                .Select(e => e.EnrolledAt)
                .ToListAsync())
                .Select(dt => dt.Date)
                .ToList();

            var dateGroups = enrollmentDates
                .GroupBy(d => d)
                .ToDictionary(g => g.Key, g => g.Count());

            var result = new List<RegistrationAnalyticsDto>();
            for (var d = startDate; d <= now; d = d.AddDays(1))
            {
                dateGroups.TryGetValue(d, out var count);
                result.Add(new RegistrationAnalyticsDto
                {
                    Date = d.ToString("MMM dd", CultureInfo.InvariantCulture),
                    DateIso = d.ToString("yyyy-MM-dd"),
                    Count = count
                });
            }

            _cache?.Set(cacheKey, result, TimeSpan.FromSeconds(60));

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
    }
}
