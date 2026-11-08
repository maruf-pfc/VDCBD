using VDCBD.API.DTOs.Payment;

namespace VDCBD.API.Interfaces
{
    public interface IPaymentService
    {
        Task<PaymentResponseDto> RequestEnrollmentAsync(string userId, InitiatePaymentDto request);
        Task<List<PaymentRecordDetailDto>> GetAllPaymentsAsync();
        Task<VDCBD.API.Common.PagedResult<PaymentRecordDetailDto>> GetPagedPaymentsAsync(VDCBD.API.Common.PaginationParams pagination);
        Task<VDCBD.API.Common.PagedResult<PaymentRecordDetailDto>> GetFilteredPaymentsAsync(PaymentFilterParams filter);
        Task<PaymentSummaryStatsDto> GetPaymentSummaryStatsAsync(bool refresh = false);
        void InvalidatePaymentCache();
        Task<bool> ApprovePaymentAsync(Guid paymentId);
        Task<bool> RefundPaymentAsync(Guid paymentId);
        Task<PaymentResponseDto> InitiateSSLCommerzPaymentAsync(string userId, Guid courseId, string backendBaseUrl);
        Task<string> HandleSSLCommerzCallbackAsync(string tranId, string valId, string status);
        Task<(byte[] PdfBytes, string FileName)> GetInvoicePdfAsync(Guid paymentId, string userId, bool isAdmin);
    }
}
