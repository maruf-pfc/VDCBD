using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using VDCBD.API.Configs;
using VDCBD.API.DTOs.Dashboard;
using VDCBD.API.Interfaces;

namespace VDCBD.API.Services
{
    public class DashboardService : IDashboardService
    {
        private readonly AppDbContext _context;

        public DashboardService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<AdminDashboardSummaryDto> GetSummaryAsync()
        {
            var now = DateTime.UtcNow;
            var past30Days = now.AddDays(-30);
            var prev60Days = now.AddDays(-60);
            var past30DaysOffset = DateTimeOffset.UtcNow.AddDays(-30);
            var prev60DaysOffset = DateTimeOffset.UtcNow.AddDays(-60);

            // 1. Total Users
            var totalUsers = await _context.Users.CountAsync();
            var usersThisMonth = await _context.Users.CountAsync(u => u.CreatedAt >= past30Days);
            var usersPrevMonth = await _context.Users.CountAsync(u => u.CreatedAt >= prev60Days && u.CreatedAt < past30Days);
            double? userGrowth = CalculateGrowth(usersThisMonth, usersPrevMonth);

            // 2. Total Courses
            var totalCourses = await _context.Courses.CountAsync();
            var coursesThisMonth = await _context.Courses.CountAsync(c => c.CreatedAt >= past30DaysOffset);
            var coursesPrevMonth = await _context.Courses.CountAsync(c => c.CreatedAt >= prev60DaysOffset && c.CreatedAt < past30DaysOffset);
            double? courseGrowth = CalculateGrowth(coursesThisMonth, coursesPrevMonth);

            // 3. Total Enrollments
            var totalEnrollments = await _context.Enrollments.CountAsync();
            var enrollmentsThisMonth = await _context.Enrollments.CountAsync(e => e.EnrolledAt >= past30Days);
            var enrollmentsPrevMonth = await _context.Enrollments.CountAsync(e => e.EnrolledAt >= prev60Days && e.EnrolledAt < past30Days);
            double? enrollmentGrowth = CalculateGrowth(enrollmentsThisMonth, enrollmentsPrevMonth);

            // 4. Upcoming Seminars
            var upcomingSeminarsCount = await _context.Seminars
                .CountAsync(s => s.IsActive && (s.ScheduledAt == null || s.ScheduledAt >= now));
            var seminarsThisMonth = await _context.Seminars.CountAsync(s => s.CreatedAt >= past30Days);
            var seminarsPrevMonth = await _context.Seminars.CountAsync(s => s.CreatedAt >= prev60Days && s.CreatedAt < past30Days);
            double? seminarGrowth = CalculateGrowth(seminarsThisMonth, seminarsPrevMonth);

            // 5. Total Blog Posts
            var totalBlogPosts = await _context.BlogPosts.CountAsync();
            var blogsThisMonth = await _context.BlogPosts.CountAsync(b => b.CreatedAt >= past30Days);
            var blogsPrevMonth = await _context.BlogPosts.CountAsync(b => b.CreatedAt >= prev60Days && b.CreatedAt < past30Days);
            double? blogGrowth = CalculateGrowth(blogsThisMonth, blogsPrevMonth);

            // 7-day sparklines (safely queried with strict UTC)
            var startDate = DateTime.SpecifyKind(now.Date.AddDays(-6), DateTimeKind.Utc);
            var startDateOffset = new DateTimeOffset(startDate, TimeSpan.Zero);

            var userTimestamps = await _context.Users
                .Where(u => u.CreatedAt >= startDate)
                .Select(u => u.CreatedAt)
                .ToListAsync();

            var courseTimestamps = (await _context.Courses
                .Where(c => c.CreatedAt >= startDateOffset)
                .Select(c => c.CreatedAt)
                .ToListAsync())
                .Select(dto => dto.UtcDateTime)
                .ToList();

            var enrollmentTimestamps = await _context.Enrollments
                .Where(e => e.EnrolledAt >= startDate)
                .Select(e => e.EnrolledAt)
                .ToListAsync();

            var seminarTimestamps = await _context.Seminars
                .Where(s => s.CreatedAt >= startDate)
                .Select(s => s.CreatedAt)
                .ToListAsync();

            var blogTimestamps = await _context.BlogPosts
                .Where(b => b.CreatedAt >= startDate)
                .Select(b => b.CreatedAt)
                .ToListAsync();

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

            return new AdminDashboardSummaryDto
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
        }

        public async Task<List<RegistrationAnalyticsDto>> GetRegistrationAnalyticsAsync(int days = 30)
        {
            var clampedDays = Math.Clamp(days, 7, 90);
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

            return result;
        }

        public async Task<List<RegistrationAnalyticsDto>> GetEnrollmentAnalyticsAsync(int days = 30)
        {
            var clampedDays = Math.Clamp(days, 7, 90);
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
