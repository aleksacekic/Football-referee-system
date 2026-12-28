using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballRef.Api.src.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddRefereeNoteAndMileage : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "referee_note",
                table: "matches",
                type: "character varying(2000)",
                maxLength: 2000,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "kilometers",
                table: "match_officials",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "rate_per_km",
                table: "match_officials",
                type: "numeric(8,2)",
                precision: 8,
                scale: 2,
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "ck_matches_referee_note",
                table: "matches",
                sql: "referee_note IS NULL OR status = 'PLAYED'");

            migrationBuilder.AddCheckConstraint(
                name: "ck_match_officials_mileage",
                table: "match_officials",
                sql: "(kilometers IS NULL) = (rate_per_km IS NULL) AND kilometers > 0 AND rate_per_km > 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_matches_referee_note",
                table: "matches");

            migrationBuilder.DropCheckConstraint(
                name: "ck_match_officials_mileage",
                table: "match_officials");

            migrationBuilder.DropColumn(
                name: "referee_note",
                table: "matches");

            migrationBuilder.DropColumn(
                name: "kilometers",
                table: "match_officials");

            migrationBuilder.DropColumn(
                name: "rate_per_km",
                table: "match_officials");
        }
    }
}
