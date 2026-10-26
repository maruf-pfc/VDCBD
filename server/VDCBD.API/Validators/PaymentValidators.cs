using FluentValidation;
using VDCBD.API.DTOs.Payment;

namespace VDCBD.API.Validators
{
    public class InitiatePaymentDtoValidator : AbstractValidator<InitiatePaymentDto>
    {
        public InitiatePaymentDtoValidator()
        {
            RuleFor(x => x.CourseId)
                .NotEmpty().WithMessage("Course ID is required.");

            RuleFor(x => x.PaymentMethod)
                .NotEmpty().WithMessage("Payment method is required.");

            RuleFor(x => x.PhoneNumber)
                .NotEmpty()
                .When(x => !string.Equals(x.PaymentMethod, "SSLCommerz", StringComparison.OrdinalIgnoreCase) &&
                           !string.Equals(x.PaymentMethod, "Free", StringComparison.OrdinalIgnoreCase))
                .WithMessage("Phone number is required for manual mobile payments.");

            RuleFor(x => x.TransactionId)
                .NotEmpty()
                .When(x => !string.Equals(x.PaymentMethod, "SSLCommerz", StringComparison.OrdinalIgnoreCase) &&
                           !string.Equals(x.PaymentMethod, "Free", StringComparison.OrdinalIgnoreCase))
                .WithMessage("Transaction ID is required for manual mobile payments.");
        }
    }

    public class InitiateSSLCommerzPaymentDtoValidator : AbstractValidator<InitiateSSLCommerzPaymentDto>
    {
        public InitiateSSLCommerzPaymentDtoValidator()
        {
            RuleFor(x => x.CourseId)
                .NotEmpty().WithMessage("Course ID is required.");
        }
    }
}
