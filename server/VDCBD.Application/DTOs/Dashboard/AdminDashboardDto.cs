using System;
using System.Collections.Generic;

namespace VDCBD.API.DTOs.Dashboard
{
    public class AdminDashboardSummaryDto
    {
        // 5 KPI Cards
        public int TotalUsers { get; set; }
        public double? UserGrowthRate { get; set; }
        public List<int> UserSparkline { get; set; } = [];

        public int TotalCourses { get; set; }
        public double? CourseGrowthRate { get; set; }
        public List<int> CourseSparkline { get; set; } = [];

        public int TotalEnrollments { get; set; }
        public double? EnrollmentGrowthRate { get; set; }
        public List<int> EnrollmentSparkline { get; set; } = [];

        public int UpcomingSeminarsCount { get; set; }
        public double? SeminarGrowthRate { get; set; }
        public List<int> SeminarSparkline { get; set; } = [];

        public int TotalBlogPosts { get; set; }
        public double? BlogGrowthRate { get; set; }
        public List<int> BlogSparkline { get; set; } = [];

        // 3 Lower Data Panels
        public List<DashboardEnrollmentDto> RecentEnrollments { get; set; } = [];
        public List<DashboardPaymentDto> RecentPayments { get; set; } = [];
        public List<DashboardSeminarDto> UpcomingSeminars { get; set; } = [];
    }

    public class DashboardEnrollmentDto
    {
        public Guid Id { get; set; }
        public string StudentId { get; set; } = string.Empty;
        public string StudentName { get; set; } = string.Empty;
        public string? StudentAvatar { get; set; }
        public Guid CourseId { get; set; }
        public string CourseTitle { get; set; } = string.Empty;
        public DateTime EnrolledAt { get; set; }
        public bool IsActive { get; set; }
    }

    public class DashboardPaymentDto
    {
        public Guid Id { get; set; }
        public string CustomerName { get; set; } = string.Empty;
        public string CourseTitle { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "BDT";
        public string Status { get; set; } = "Pending";
        public string? PaymentMethod { get; set; }
        public string? TransactionId { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class DashboardSeminarDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string DateText { get; set; } = string.Empty;
        public string TimeText { get; set; } = string.Empty;
        public DateTime? ScheduledAt { get; set; }
        public string Location { get; set; } = "ONLINE";
        public string? ImageUrl { get; set; }
        public bool IsFree { get; set; } = true;
        public string FormUrl { get; set; } = string.Empty;
        public int? RegisteredCount { get; set; }
    }

    public class RegistrationAnalyticsDto
    {
        public string Date { get; set; } = string.Empty; // e.g. "Apr 13"
        public string DateIso { get; set; } = string.Empty; // "2026-04-13"
        public int Count { get; set; }
    }
}
