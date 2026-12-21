using VDCBD.API.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace VDCBD.API.Configs
{
    public class AppDbContext : IdentityDbContext<ApplicationUser>
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<Course> Courses { get; set; }
        public DbSet<CourseModule> CourseModules { get; set; }
        public DbSet<VideoLesson> VideoLessons { get; set; }
        public DbSet<ResourceLink> ResourceLinks { get; set; }
        public DbSet<LessonProgress> LessonProgresses { get; set; }
        public DbSet<Certificate> Certificates { get; set; }
        public DbSet<Project> Projects { get; set; }
        public DbSet<Enrollment> Enrollments { get; set; }
        public DbSet<PaymentRecord> Payments { get; set; }
        public DbSet<ContentBlock> ContentBlocks { get; set; }
        public DbSet<JobPost> JobPosts { get; set; }
        public DbSet<CourseFeedback> CourseFeedbacks { get; set; }
        public DbSet<Service> Services { get; set; }
        public DbSet<Faq> Faqs { get; set; }
        public DbSet<BlogPost> BlogPosts { get; set; }
        public DbSet<BlogComment> BlogComments { get; set; }
        public DbSet<Seminar> Seminars { get; set; }
        public DbSet<Partner> Partners { get; set; }
        public DbSet<RefreshToken> RefreshTokens { get; set; }
        public DbSet<EmailOutbox> EmailOutboxes { get; set; }
        public DbSet<EmailLog> EmailLogs { get; set; }
        public DbSet<InvoiceRecord> Invoices { get; set; }
        public DbSet<RefundRecord> Refunds { get; set; }

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            builder.Entity<RefreshToken>()
                .HasIndex(rt => rt.Token)
                .IsUnique();

            builder.Entity<RefreshToken>()
                .HasIndex(rt => rt.UserId);

            builder.Entity<RefreshToken>()
                .Property(rt => rt.RevokedAt).IsConcurrencyToken();

            // Prevent duplicate progress entries per user per lesson
            builder.Entity<LessonProgress>()
                .HasIndex(lp => new { lp.UserId, lp.LessonId })
                .IsUnique();

            builder.Entity<LessonProgress>()
                .HasIndex(lp => lp.LessonId);

            builder.Entity<LessonProgress>()
                .HasIndex(lp => lp.UserId);

            // Prevent duplicate active or historical enrollment rows for the same user/course pair
            builder.Entity<Enrollment>()
                .HasIndex(e => new { e.UserId, e.CourseId })
                .IsUnique();

            // Prevent duplicate certificates per user per course
            builder.Entity<Certificate>()
                .HasIndex(c => new { c.UserId, c.CourseId })
                .IsUnique();

            builder.Entity<Certificate>()
                .HasIndex(c => c.CertificateNumber)
                .IsUnique();

            builder.Entity<PaymentRecord>()
                .Property(p => p.Status).IsConcurrencyToken();

            builder.Entity<Enrollment>()
                .Property(e => e.IsActive).IsConcurrencyToken();

            builder.Entity<PaymentRecord>()
                .HasIndex(p => p.TransactionId)
                .IsUnique();

            builder.Entity<PaymentRecord>()
                .HasIndex(p => new { p.UserId, p.CreatedAt });

            builder.Entity<PaymentRecord>()
                .HasIndex(p => new { p.Status, p.CreatedAt });

            builder.Entity<Course>()
                .HasIndex(c => c.IsPublished);

            builder.Entity<BlogPost>()
                .HasIndex(b => new { b.IsPublished, b.CreatedAt });

            builder.Entity<BlogComment>()
                .HasIndex(c => new { c.BlogPostId, c.ParentCommentId, c.CreatedAt });

            builder.Entity<ApplicationUser>()
                .HasIndex(u => new { u.Role, u.IsActive });

            builder.Entity<Seminar>()
                .HasIndex(s => new { s.IsActive, s.ScheduledAt });

            builder.Entity<Seminar>()
                .HasIndex(s => new { s.Status, s.ScheduledAt });

            // Unique slug for BlogPosts
            builder.Entity<BlogPost>()
                .HasIndex(b => b.Slug)
                .IsUnique();

            // Configure comments self-referencing relationship
            builder.Entity<BlogComment>()
                .HasOne(c => c.ParentComment)
                .WithMany(c => c.Replies)
                .HasForeignKey(c => c.ParentCommentId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<Course>()
                .ToTable(t => t.HasCheckConstraint("CK_Courses_Price_NonNegative", "\"Price\" >= 0"));

            builder.Entity<PaymentRecord>()
                .ToTable(t => t.HasCheckConstraint("CK_Payments_Amount_NonNegative", "\"Amount\" >= 0"));

            builder.Entity<CourseFeedback>()
                .ToTable(t => t.HasCheckConstraint("CK_CourseFeedbacks_Rating_Range", "\"Rating\" >= 1 AND \"Rating\" <= 5"));

            // Email Outbox
            builder.Entity<EmailOutbox>()
                .HasIndex(o => new { o.Status, o.NextAttemptAt });

            builder.Entity<EmailOutbox>()
                .HasIndex(o => o.IdempotencyKey)
                .IsUnique();

            // Email Log
            builder.Entity<EmailLog>()
                .HasIndex(l => l.ResendEmailId);

            builder.Entity<EmailLog>()
                .HasIndex(l => new { l.RecipientEmail, l.CreatedAt });

            builder.Entity<EmailLog>()
                .HasIndex(l => new { l.EventType, l.CreatedAt });

            // Invoices
            builder.Entity<InvoiceRecord>()
                .HasIndex(i => i.InvoiceNumber)
                .IsUnique();

            builder.Entity<InvoiceRecord>()
                .HasIndex(i => i.PaymentId)
                .IsUnique();

            // Refunds
            builder.Entity<RefundRecord>()
                .HasIndex(r => r.RefundTransactionId)
                .IsUnique();

            builder.Entity<RefundRecord>()
                .HasIndex(r => r.PaymentId);
        }
    }
}
