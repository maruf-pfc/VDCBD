using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using VDCBD.API.Interfaces;
using VDCBD.API.Models;

namespace VDCBD.API.Email
{
    public class InvoicePdfService : IInvoicePdfService
    {
        public InvoicePdfService()
        {
            QuestPDF.Settings.License = LicenseType.Community;
        }

        public Task<byte[]> GenerateInvoicePdfAsync(InvoiceRecord invoice, Course course, ApplicationUser user)
        {
            var customerName = !string.IsNullOrWhiteSpace(invoice.CustomerName)
                ? invoice.CustomerName
                : (!string.IsNullOrWhiteSpace(user.FullName) ? user.FullName : "Valued Customer");

            var customerEmail = !string.IsNullOrWhiteSpace(invoice.CustomerEmail)
                ? invoice.CustomerEmail
                : (user.Email ?? string.Empty);

            var courseTitle = !string.IsNullOrWhiteSpace(invoice.CourseTitle)
                ? invoice.CourseTitle
                : (course.Title ?? "VDCBD Professional Course");

            var issueDate = invoice.IssueDate.ToString("MMMM dd, yyyy");
            var amountText = $"{invoice.Amount:N2} {invoice.Currency}";

            var document = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(40);
                    page.DefaultTextStyle(t => t.FontFamily("Helvetica").FontSize(10).FontColor("#334155"));

                    page.Header().Column(col =>
                    {
                        col.Item().Row(row =>
                        {
                            row.RelativeItem().Column(brand =>
                            {
                                brand.Item().Text("VICTORY DESIGN & CONSTRUCTION")
                                    .FontSize(16).Bold().FontColor("#135C7C");
                                brand.Item().Text("Architectural & Structural Engineering Consultancy")
                                    .FontSize(9).FontColor("#64748b");
                                brand.Item().Text("Dhaka & Cumilla, Bangladesh • vdcbd.com")
                                    .FontSize(8.5f).FontColor("#94a3b8");
                            });

                            row.ConstantItem(180).AlignRight().Column(inv =>
                            {
                                inv.Item().Text("PAYMENT RECEIPT")
                                    .FontSize(16).Bold().FontColor("#0f172a");
                                inv.Item().PaddingTop(2).Text($"Invoice #: {invoice.InvoiceNumber}")
                                    .FontSize(9).SemiBold().FontColor("#135C7C");
                                inv.Item().Text($"Date: {issueDate}")
                                    .FontSize(8.5f).FontColor("#64748b");
                                inv.Item().PaddingTop(2).Text("STATUS: PAID")
                                    .FontSize(9).Bold().FontColor("#16a34a");
                            });
                        });

                        col.Item().PaddingVertical(14).LineHorizontal(1).LineColor("#e2e8f0");
                    });

                    page.Content().Column(col =>
                    {
                        // Bill To & Payment Info Row
                        col.Item().Row(row =>
                        {
                            row.RelativeItem().Column(customer =>
                            {
                                customer.Item().Text("BILLED TO:").FontSize(8.5f).Bold().FontColor("#94a3b8");
                                customer.Item().PaddingTop(2).Text(customerName).FontSize(11).Bold().FontColor("#0f172a");
                                customer.Item().Text(customerEmail).FontSize(9).FontColor("#475569");
                                if (!string.IsNullOrWhiteSpace(user.PhoneNumber))
                                {
                                    customer.Item().Text($"Phone: {user.PhoneNumber}").FontSize(8.5f).FontColor("#64748b");
                                }
                            });

                            row.RelativeItem().Column(payment =>
                            {
                                payment.Item().Text("PAYMENT DETAILS:").FontSize(8.5f).Bold().FontColor("#94a3b8");
                                payment.Item().PaddingTop(2).Text($"Method: {invoice.PaymentMethod}").FontSize(9).FontColor("#334155");
                                payment.Item().Text($"Transaction Ref: {invoice.TransactionId}").FontSize(9).FontColor("#334155");
                                payment.Item().Text($"Currency: {invoice.Currency}").FontSize(9).FontColor("#334155");
                            });
                        });

                        col.Item().PaddingVertical(18);

                        // Line items table
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(cols =>
                            {
                                cols.ConstantColumn(30);
                                cols.RelativeColumn();
                                cols.ConstantColumn(50);
                                cols.ConstantColumn(100);
                                cols.ConstantColumn(100);
                            });

                            table.Header(header =>
                            {
                                header.Cell().Background("#f1f5f9").Padding(8).Text("#").FontSize(9).Bold().FontColor("#475569");
                                header.Cell().Background("#f1f5f9").Padding(8).Text("DESCRIPTION").FontSize(9).Bold().FontColor("#475569");
                                header.Cell().Background("#f1f5f9").Padding(8).AlignCenter().Text("QTY").FontSize(9).Bold().FontColor("#475569");
                                header.Cell().Background("#f1f5f9").Padding(8).AlignRight().Text("RATE").FontSize(9).Bold().FontColor("#475569");
                                header.Cell().Background("#f1f5f9").Padding(8).AlignRight().Text("AMOUNT").FontSize(9).Bold().FontColor("#475569");
                            });

                            table.Cell().BorderBottom(1).BorderColor("#f1f5f9").Padding(8).Text("1");
                            table.Cell().BorderBottom(1).BorderColor("#f1f5f9").Padding(8).Column(c =>
                            {
                                c.Item().Text(courseTitle).Bold().FontColor("#0f172a");
                                c.Item().Text("Professional Training & Certification Enrollment").FontSize(8).FontColor("#64748b");
                            });
                            table.Cell().BorderBottom(1).BorderColor("#f1f5f9").Padding(8).AlignCenter().Text("1");
                            table.Cell().BorderBottom(1).BorderColor("#f1f5f9").Padding(8).AlignRight().Text(amountText);
                            table.Cell().BorderBottom(1).BorderColor("#f1f5f9").Padding(8).AlignRight().Text(amountText).Bold();
                        });

                        col.Item().PaddingTop(12);

                        // Summary Totals
                        col.Item().AlignRight().Width(240).Column(totals =>
                        {
                            totals.Item().Row(r =>
                            {
                                r.RelativeItem().Text("Subtotal:").FontSize(9).FontColor("#64748b");
                                r.RelativeItem().AlignRight().Text(amountText).FontSize(9);
                            });
                            totals.Item().PaddingTop(4).Row(r =>
                            {
                                r.RelativeItem().Text("Tax / VAT (0%):").FontSize(9).FontColor("#64748b");
                                r.RelativeItem().AlignRight().Text($"0.00 {invoice.Currency}").FontSize(9);
                            });
                            totals.Item().PaddingVertical(6).LineHorizontal(1).LineColor("#e2e8f0");
                            totals.Item().Row(r =>
                            {
                                r.RelativeItem().Text("Total Paid:").FontSize(11).Bold().FontColor("#0f172a");
                                r.RelativeItem().AlignRight().Text(amountText).FontSize(12).Bold().FontColor("#16a34a");
                            });
                        });

                        col.Item().PaddingTop(30);

                        // Information Box
                        col.Item().Background("#f8fafc").Border(1).BorderColor("#e2e8f0").Padding(12).Column(box =>
                        {
                            box.Item().Text("Enrollment & Course Access").FontSize(9).Bold().FontColor("#135C7C");
                            box.Item().PaddingTop(2)
                                .Text("Your course is active in your VDCBD student dashboard. You can access video lessons, design resources, and certificate examinations anytime.")
                                .FontSize(8.5f).FontColor("#475569");
                        });
                    });

                    page.Footer().Column(footer =>
                    {
                        footer.Item().LineHorizontal(1).LineColor("#e2e8f0");
                        footer.Item().PaddingTop(8).Row(r =>
                        {
                            r.RelativeItem().Text("This is a computer-generated receipt valid without physical signature.")
                                .FontSize(7.5f).FontColor("#94a3b8");
                            r.RelativeItem().AlignRight().Text($"Generated: {DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC")
                                .FontSize(7.5f).FontColor("#94a3b8");
                        });
                    });
                });
            });

            return Task.FromResult(document.GeneratePdf());
        }
    }
}

