using VDCBD.API.Models;

namespace VDCBD.API.Interfaces
{
    public interface IInvoicePdfService
    {
        Task<byte[]> GenerateInvoicePdfAsync(InvoiceRecord invoice, Course course, ApplicationUser user);
    }
}

