using System.ComponentModel.DataAnnotations;

namespace VDCBD.API.DTOs.Payment
{
    public class InitiatePaymentDto
    {
        [Required]
        public Guid CourseId { get; set; }

        [Required]
        public string PaymentMethod { get; set; } = string.Empty;

        // Only manual paid enrollment requires a transaction reference and phone.
        // The payment service validates these conditionally against the course price.
        public string? TransactionId { get; set; }

        public string? PhoneNumber { get; set; }

        [Required]
        public decimal Amount { get; set; }
    }
}
