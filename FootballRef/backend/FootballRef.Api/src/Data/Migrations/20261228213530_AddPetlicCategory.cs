using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballRef.Api.src.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddPetlicCategory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_teams_category_values",
                table: "teams");

            migrationBuilder.AddCheckConstraint(
                name: "ck_teams_category_values",
                table: "teams",
                sql: "category IN ('SENIOR', 'YOUTH', 'CADET', 'PIONEER', 'PETLIC')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_teams_category_values",
                table: "teams");

            migrationBuilder.AddCheckConstraint(
                name: "ck_teams_category_values",
                table: "teams",
                sql: "category IN ('SENIOR', 'YOUTH', 'CADET', 'PIONEER')");
        }
    }
}
