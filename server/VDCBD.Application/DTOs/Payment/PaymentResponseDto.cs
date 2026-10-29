namespace VDCBD.API.DTOs.Payment
{
    public class PaymentResponseDto
    {
        public string TransactionId { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public bool IsEnrolled { get; set; }
        public string? GatewayPageURL { get; set; }
    }

    public class PaymentRecordDetailDto
    {
        public Guid Id { get; set; }
        public string UserId { get; set; } = string.Empty;
        public string UserEmail { get; set; } = string.Empty;
        public string UserFullName { get; set; } = string.Empty;
        public string? UserAvatar { get; set; }
        public Guid CourseId { get; set; }
        public string CourseTitle { get; set; } = string.Empty;
        public string? CourseDescription { get; set; }
        public decimal CoursePrice { get; set; }
        public string? CourseThumbnail { get; set; }
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "BDT";
        public string Status { get; set; } = string.Empty;
        public string? TransactionId { get; set; }
        public string? PaymentMethod { get; set; }
        public string? PhoneNumber { get; set; }
        public DateTime CreatedAt { get; set; }
        
        // Enrollment details
        public bool IsEnrolled { get; set; }
        public DateTime? EnrolledAt { get; set; }
        public bool? EnrollmentIsActive { get; set; }
    }

    public class PaymentSummaryStatsDto
    {
        public int TotalPayments { get; set; }
        public double? TotalGrowthRate { get; set; }
        public List<int> TotalSparkline { get; set; } = new();

        public int PendingPayments { get; set; }
        public double? PendingGrowthRate { get; set; }
        public List<int> PendingSparkline { get; set; } = new();

        public int ApprovedPayments { get; set; }
        public double? ApprovedGrowthRate { get; set; }
        public List<int> ApprovedSparkline { get; set; } = new();

        public int RefundedPayments { get; set; }
        public double? RefundedGrowthRate { get; set; }
        public List<int> RefundedSparkline { get; set; } = new();
    }

    public class PaymentFilterParams : VDCBD.API.Common.PaginationParams
    {
        public string? Search { get; set; }
        public string? Status { get; set; } // "all", "pending", "approved", "failed", "refunded"
        public string? PaymentMethod { get; set; }
        public Guid? CourseId { get; set; }
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }
        public string? SortBy { get; set; } = "date_desc"; // "date_desc", "date_asc", "amount_desc", "amount_asc"
        public bool Refresh { get; set; } = false;
    }
}
