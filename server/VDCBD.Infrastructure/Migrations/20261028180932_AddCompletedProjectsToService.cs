using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VDCBD.API.Migrations
{
    /// <inheritdoc />
    public partial class AddCompletedProjectsToService : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CompletedProjects",
                table: "Services",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CompletedProjects",
                table: "Services");
        }
    }
}
