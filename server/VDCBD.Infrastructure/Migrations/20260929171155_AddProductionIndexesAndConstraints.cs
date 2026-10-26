using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VDCBD.API.Migrations
{
    /// <inheritdoc />
    public partial class AddProductionIndexesAndConstraints : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Payments_UserId",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "IX_Enrollments_UserId",
                table: "Enrollments");

            migrationBuilder.DropIndex(
                name: "IX_BlogComments_BlogPostId",
                table: "BlogComments");

            migrationBuilder.CreateIndex(
                name: "IX_Seminars_IsActive_ScheduledAt",
                table: "Seminars",
                columns: new[] { "IsActive", "ScheduledAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Payments_Status_CreatedAt",
                table: "Payments",
                columns: new[] { "Status", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Payments_TransactionId",
                table: "Payments",
                column: "TransactionId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Payments_UserId_CreatedAt",
                table: "Payments",
                columns: new[] { "UserId", "CreatedAt" });

            migrationBuilder.AddCheckConstraint(
                name: "CK_Payments_Amount_NonNegative",
                table: "Payments",
                sql: "\"Amount\" >= 0");

            migrationBuilder.CreateIndex(
                name: "IX_LessonProgresses_UserId",
                table: "LessonProgresses",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Enrollments_UserId_CourseId",
                table: "Enrollments",
                columns: new[] { "UserId", "CourseId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Courses_IsPublished",
                table: "Courses",
                column: "IsPublished");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Courses_Price_NonNegative",
                table: "Courses",
                sql: "\"Price\" >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_CourseFeedbacks_Rating_Range",
                table: "CourseFeedbacks",
                sql: "\"Rating\" >= 1 AND \"Rating\" <= 5");

            migrationBuilder.CreateIndex(
                name: "IX_Certificates_CertificateNumber",
                table: "Certificates",
                column: "CertificateNumber",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BlogPosts_IsPublished_CreatedAt",
                table: "BlogPosts",
                columns: new[] { "IsPublished", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_BlogComments_BlogPostId_ParentCommentId_CreatedAt",
                table: "BlogComments",
                columns: new[] { "BlogPostId", "ParentCommentId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUsers_Role_IsActive",
                table: "AspNetUsers",
                columns: new[] { "Role", "IsActive" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Seminars_IsActive_ScheduledAt",
                table: "Seminars");

            migrationBuilder.DropIndex(
                name: "IX_Payments_Status_CreatedAt",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "IX_Payments_TransactionId",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "IX_Payments_UserId_CreatedAt",
                table: "Payments");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Payments_Amount_NonNegative",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "IX_LessonProgresses_UserId",
                table: "LessonProgresses");

            migrationBuilder.DropIndex(
                name: "IX_Enrollments_UserId_CourseId",
                table: "Enrollments");

            migrationBuilder.DropIndex(
                name: "IX_Courses_IsPublished",
                table: "Courses");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Courses_Price_NonNegative",
                table: "Courses");

            migrationBuilder.DropCheckConstraint(
                name: "CK_CourseFeedbacks_Rating_Range",
                table: "CourseFeedbacks");

            migrationBuilder.DropIndex(
                name: "IX_Certificates_CertificateNumber",
                table: "Certificates");

            migrationBuilder.DropIndex(
                name: "IX_BlogPosts_IsPublished_CreatedAt",
                table: "BlogPosts");

            migrationBuilder.DropIndex(
                name: "IX_BlogComments_BlogPostId_ParentCommentId_CreatedAt",
                table: "BlogComments");

            migrationBuilder.DropIndex(
                name: "IX_AspNetUsers_Role_IsActive",
                table: "AspNetUsers");

            migrationBuilder.CreateIndex(
                name: "IX_Payments_UserId",
                table: "Payments",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Enrollments_UserId",
                table: "Enrollments",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_BlogComments_BlogPostId",
                table: "BlogComments",
                column: "BlogPostId");
        }
    }
}
