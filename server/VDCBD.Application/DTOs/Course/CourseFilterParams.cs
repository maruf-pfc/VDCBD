namespace VDCBD.API.DTOs.Course
{
    public class CourseFilterParams
    {
        public string? Search { get; set; }
        public string? Status { get; set; } // "all", "published", "draft"
        public string? Instructor { get; set; }
        public string? SortBy { get; set; } // "newest", "oldest", "title", "price-asc", "price-desc"
        public int PageNumber { get; set; } = 1;
        public int PageSize { get; set; } = 9;
    }
}
