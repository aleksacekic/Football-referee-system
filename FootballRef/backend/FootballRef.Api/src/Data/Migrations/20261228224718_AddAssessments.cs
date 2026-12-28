using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace FootballRef.Api.src.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddAssessments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "assessments",
                columns: table => new
                {
                    match_id = table.Column<int>(type: "integer", nullable: false),
                    role = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    author_id = table.Column<int>(type: "integer", nullable: false),
                    mark = table.Column<decimal>(type: "numeric(3,1)", precision: 3, scale: 1, nullable: true),
                    submitted_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_assessments", x => new { x.match_id, x.role });
                    table.CheckConstraint("ck_assessments_mark", "mark BETWEEN 6 AND 10");
                    table.CheckConstraint("ck_assessments_role_values", "role IN ('REFEREE', 'ASSISTANT_1', 'ASSISTANT_2', 'FOURTH_OFFICIAL', 'DELEGATE', 'VAR', 'AVAR')");
                    table.CheckConstraint("ck_assessments_submitted", "submitted_at IS NULL OR mark IS NOT NULL");
                    table.ForeignKey(
                        name: "fk_assessments_match_officials_match_id_role",
                        columns: x => new { x.match_id, x.role },
                        principalTable: "match_officials",
                        principalColumns: new[] { "match_id", "role" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_assessments_users_author_id",
                        column: x => x.author_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "assessment_notes",
                columns: table => new
                {
                    match_id = table.Column<int>(type: "integer", nullable: false),
                    role = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    section = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    text = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_assessment_notes", x => new { x.match_id, x.role, x.section });
                    table.CheckConstraint("ck_assessment_notes_role_values", "role IN ('REFEREE', 'ASSISTANT_1', 'ASSISTANT_2', 'FOURTH_OFFICIAL', 'DELEGATE', 'VAR', 'AVAR')");
                    table.CheckConstraint("ck_assessment_notes_section_values", "section IN ('MATCH_CONTROL', 'DISCIPLINARY_CONTROL', 'PHYSICAL_CONDITION', 'TEAMWORK', 'PERSONALITY', 'FINAL_CONCLUSION', 'POSITIVE_POINTS', 'POINTS_FOR_IMPROVEMENT')");
                    table.ForeignKey(
                        name: "fk_assessment_notes_assessments_match_id_role",
                        columns: x => new { x.match_id, x.role },
                        principalTable: "assessments",
                        principalColumns: new[] { "match_id", "role" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "assessment_ratings",
                columns: table => new
                {
                    match_id = table.Column<int>(type: "integer", nullable: false),
                    role = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    criterion = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    rating = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_assessment_ratings", x => new { x.match_id, x.role, x.criterion });
                    table.CheckConstraint("ck_assessment_ratings_criterion_values", "criterion IN ('CLOSE_TO_PLAY', 'DIAGONAL_MOVEMENT', 'READY_TO_ACT', 'ENTERS_PENALTY_AREA', 'RESTART_POSITIONING')");
                    table.CheckConstraint("ck_assessment_ratings_rating_values", "rating IN ('PLUS', 'NEUTRAL', 'MINUS')");
                    table.CheckConstraint("ck_assessment_ratings_role_values", "role IN ('REFEREE', 'ASSISTANT_1', 'ASSISTANT_2', 'FOURTH_OFFICIAL', 'DELEGATE', 'VAR', 'AVAR')");
                    table.ForeignKey(
                        name: "fk_assessment_ratings_assessments_match_id_role",
                        columns: x => new { x.match_id, x.role },
                        principalTable: "assessments",
                        principalColumns: new[] { "match_id", "role" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "assessment_situations",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    match_id = table.Column<int>(type: "integer", nullable: false),
                    role = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    section = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    minute = table.Column<int>(type: "integer", nullable: false),
                    description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_assessment_situations", x => x.id);
                    table.CheckConstraint("ck_assessment_situations_minute", "minute BETWEEN 1 AND 130");
                    table.CheckConstraint("ck_assessment_situations_role_values", "role IN ('REFEREE', 'ASSISTANT_1', 'ASSISTANT_2', 'FOURTH_OFFICIAL', 'DELEGATE', 'VAR', 'AVAR')");
                    table.CheckConstraint("ck_assessment_situations_section_values", "section IN ('MATCH_CONTROL', 'DISCIPLINARY_CONTROL', 'PHYSICAL_CONDITION', 'TEAMWORK', 'PERSONALITY', 'FINAL_CONCLUSION', 'POSITIVE_POINTS', 'POINTS_FOR_IMPROVEMENT')");
                    table.ForeignKey(
                        name: "fk_assessment_situations_assessments_match_id_role",
                        columns: x => new { x.match_id, x.role },
                        principalTable: "assessments",
                        principalColumns: new[] { "match_id", "role" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_assessment_situations_match_id_role",
                table: "assessment_situations",
                columns: new[] { "match_id", "role" });

            migrationBuilder.CreateIndex(
                name: "ix_assessments_author_id",
                table: "assessments",
                column: "author_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "assessment_notes");

            migrationBuilder.DropTable(
                name: "assessment_ratings");

            migrationBuilder.DropTable(
                name: "assessment_situations");

            migrationBuilder.DropTable(
                name: "assessments");
        }
    }
}
