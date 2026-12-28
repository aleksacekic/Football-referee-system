using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FootballRef.Api.src.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddAssessmentDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_assessments_submitted",
                table: "assessments");

            migrationBuilder.DropCheckConstraint(
                name: "ck_assessment_situations_section_values",
                table: "assessment_situations");

            migrationBuilder.DropCheckConstraint(
                name: "ck_assessment_ratings_criterion_values",
                table: "assessment_ratings");

            migrationBuilder.DropCheckConstraint(
                name: "ck_assessment_notes_section_values",
                table: "assessment_notes");

            migrationBuilder.AddColumn<string>(
                name: "difficulty",
                table: "assessments",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "mark_without_error",
                table: "assessments",
                type: "numeric(3,1)",
                precision: 3,
                scale: 1,
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessments_difficulty_values",
                table: "assessments",
                sql: "difficulty IN ('NORMAL', 'DIFFICULT', 'VERY_DIFFICULT')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessments_mark_without_error",
                table: "assessments",
                sql: "mark_without_error <= 10 AND mark_without_error > coalesce(mark, 5.9)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessments_submitted",
                table: "assessments",
                sql: "submitted_at IS NULL OR (mark IS NOT NULL AND difficulty IS NOT NULL)");

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessment_situations_section_values",
                table: "assessment_situations",
                sql: "section IN ('GENERAL', 'MATCH_CONTROL', 'DISCIPLINARY_CONTROL', 'PHYSICAL_CONDITION', 'TEAMWORK', 'PERSONALITY', 'FINAL_CONCLUSION', 'POSITIVE_POINTS', 'POINTS_FOR_IMPROVEMENT', 'PERFORMANCE')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessment_ratings_criterion_values",
                table: "assessment_ratings",
                sql: "criterion IN ('CLOSE_TO_PLAY', 'DIAGONAL_MOVEMENT', 'READY_TO_ACT', 'ENTERS_PENALTY_AREA', 'RESTART_POSITIONING', 'OFFSIDE_DECISIONS', 'ASSISTANT_POSITIONING', 'REFEREE_TEAMWORK', 'NEARBY_FOULS', 'RESTART_CONTROL')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessment_notes_section_values",
                table: "assessment_notes",
                sql: "section IN ('GENERAL', 'MATCH_CONTROL', 'DISCIPLINARY_CONTROL', 'PHYSICAL_CONDITION', 'TEAMWORK', 'PERSONALITY', 'FINAL_CONCLUSION', 'POSITIVE_POINTS', 'POINTS_FOR_IMPROVEMENT', 'PERFORMANCE')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_assessments_difficulty_values",
                table: "assessments");

            migrationBuilder.DropCheckConstraint(
                name: "ck_assessments_mark_without_error",
                table: "assessments");

            migrationBuilder.DropCheckConstraint(
                name: "ck_assessments_submitted",
                table: "assessments");

            migrationBuilder.DropCheckConstraint(
                name: "ck_assessment_situations_section_values",
                table: "assessment_situations");

            migrationBuilder.DropCheckConstraint(
                name: "ck_assessment_ratings_criterion_values",
                table: "assessment_ratings");

            migrationBuilder.DropCheckConstraint(
                name: "ck_assessment_notes_section_values",
                table: "assessment_notes");

            migrationBuilder.DropColumn(
                name: "difficulty",
                table: "assessments");

            migrationBuilder.DropColumn(
                name: "mark_without_error",
                table: "assessments");

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessments_submitted",
                table: "assessments",
                sql: "submitted_at IS NULL OR mark IS NOT NULL");

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessment_situations_section_values",
                table: "assessment_situations",
                sql: "section IN ('MATCH_CONTROL', 'DISCIPLINARY_CONTROL', 'PHYSICAL_CONDITION', 'TEAMWORK', 'PERSONALITY', 'FINAL_CONCLUSION', 'POSITIVE_POINTS', 'POINTS_FOR_IMPROVEMENT')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessment_ratings_criterion_values",
                table: "assessment_ratings",
                sql: "criterion IN ('CLOSE_TO_PLAY', 'DIAGONAL_MOVEMENT', 'READY_TO_ACT', 'ENTERS_PENALTY_AREA', 'RESTART_POSITIONING')");

            migrationBuilder.AddCheckConstraint(
                name: "ck_assessment_notes_section_values",
                table: "assessment_notes",
                sql: "section IN ('MATCH_CONTROL', 'DISCIPLINARY_CONTROL', 'PHYSICAL_CONDITION', 'TEAMWORK', 'PERSONALITY', 'FINAL_CONCLUSION', 'POSITIVE_POINTS', 'POINTS_FOR_IMPROVEMENT')");
        }
    }
}
