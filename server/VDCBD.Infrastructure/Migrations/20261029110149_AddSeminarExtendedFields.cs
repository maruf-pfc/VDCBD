using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VDCBD.API.Migrations
{
    /// <inheritdoc />
    public partial class AddSeminarExtendedFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Capacity",
                table: "Seminars",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Description",
                table: "Seminars",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "EndAt",
                table: "Seminars",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FullDescription",
                table: "Seminars",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ImagePublicId",
                table: "Seminars",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ImageUrl",
                table: "Seminars",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "JoinUrl",
                table: "Seminars",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RegisteredCount",
                table: "Seminars",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "SeminarType",
                table: "Seminars",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "SpeakersJson",
                table: "Seminars",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "Seminars",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateIndex(
                name: "IX_Seminars_Status_ScheduledAt",
                table: "Seminars",
                columns: new[] { "Status", "ScheduledAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Seminars_Status_ScheduledAt",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "Capacity",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "Description",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "EndAt",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "FullDescription",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "ImagePublicId",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "ImageUrl",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "JoinUrl",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "RegisteredCount",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "SeminarType",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "SpeakersJson",
                table: "Seminars");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "Seminars");
        }
    }
}
