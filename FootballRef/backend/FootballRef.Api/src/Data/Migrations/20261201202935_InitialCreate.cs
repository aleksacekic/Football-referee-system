using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace FootballRef.Api.src.Data.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:PostgresExtension:btree_gist", ",,");

            migrationBuilder.CreateTable(
                name: "clubs",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    short_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    logo_path = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_clubs", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "leagues",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_leagues", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "members",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    first_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    last_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    birth_date = table.Column<DateOnly>(type: "date", nullable: true),
                    type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    position = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    staff_role = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_members", x => x.id);
                    table.CheckConstraint("ck_members_position_values", "position IN ('GK', 'DF', 'MF', 'FW')");
                    table.CheckConstraint("ck_members_staff_role_values", "staff_role IN ('HEAD_COACH', 'ASSISTANT_COACH', 'GOALKEEPER_COACH', 'PHYSIO', 'DOCTOR', 'TEAM_MANAGER')");
                    table.CheckConstraint("ck_members_type_fields", "(type = 'PLAYER' AND staff_role IS NULL) OR (type = 'STAFF' AND position IS NULL AND staff_role IS NOT NULL)");
                    table.CheckConstraint("ck_members_type_values", "type IN ('PLAYER', 'STAFF')");
                });

            migrationBuilder.CreateTable(
                name: "seasons",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_seasons", x => x.id);
                    table.CheckConstraint("ck_seasons_dates", "end_date > start_date");
                });

            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    email = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    password_hash = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    first_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    last_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    phone = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    photo_path = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    role = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    is_active = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_users", x => x.id);
                    table.CheckConstraint("ck_users_email_lowercase", "email = lower(email)");
                    table.CheckConstraint("ck_users_role_values", "role IN ('ADMIN', 'REFEREE', 'DELEGATE', 'CLUB_REPRESENTATIVE')");
                });

            migrationBuilder.CreateTable(
                name: "venues",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    city = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_venues", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "teams",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    club_id = table.Column<int>(type: "integer", nullable: false),
                    category = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_teams", x => x.id);
                    table.CheckConstraint("ck_teams_category_values", "category IN ('SENIOR', 'YOUTH', 'CADET', 'PIONEER')");
                    table.ForeignKey(
                        name: "fk_teams_clubs_club_id",
                        column: x => x.club_id,
                        principalTable: "clubs",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "competitions",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    league_id = table.Column<int>(type: "integer", nullable: false),
                    season_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_competitions", x => x.id);
                    table.ForeignKey(
                        name: "fk_competitions_leagues_league_id",
                        column: x => x.league_id,
                        principalTable: "leagues",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_competitions_seasons_season_id",
                        column: x => x.season_id,
                        principalTable: "seasons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "club_representatives",
                columns: table => new
                {
                    club_id = table.Column<int>(type: "integer", nullable: false),
                    user_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_club_representatives", x => new { x.club_id, x.user_id });
                    table.ForeignKey(
                        name: "fk_club_representatives_clubs_club_id",
                        column: x => x.club_id,
                        principalTable: "clubs",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_club_representatives_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "referee_unavailability",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<int>(type: "integer", nullable: false),
                    date_from = table.Column<DateOnly>(type: "date", nullable: false),
                    date_to = table.Column<DateOnly>(type: "date", nullable: false),
                    reason = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_referee_unavailability", x => x.id);
                    table.CheckConstraint("ck_referee_unavailability_dates", "date_to >= date_from");
                    table.ForeignKey(
                        name: "fk_referee_unavailability_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "team_members",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    team_id = table.Column<int>(type: "integer", nullable: false),
                    member_id = table.Column<int>(type: "integer", nullable: false),
                    shirt_number = table.Column<int>(type: "integer", nullable: true),
                    joined_on = table.Column<DateOnly>(type: "date", nullable: false),
                    left_on = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_team_members", x => x.id);
                    table.CheckConstraint("ck_team_members_dates", "left_on >= joined_on");
                    table.CheckConstraint("ck_team_members_shirt_number", "shirt_number BETWEEN 1 AND 99");
                    table.ForeignKey(
                        name: "fk_team_members_members_member_id",
                        column: x => x.member_id,
                        principalTable: "members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_team_members_teams_team_id",
                        column: x => x.team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "competition_teams",
                columns: table => new
                {
                    competition_id = table.Column<int>(type: "integer", nullable: false),
                    team_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_competition_teams", x => new { x.competition_id, x.team_id });
                    table.ForeignKey(
                        name: "fk_competition_teams_competitions_competition_id",
                        column: x => x.competition_id,
                        principalTable: "competitions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_competition_teams_teams_team_id",
                        column: x => x.team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "matches",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    competition_id = table.Column<int>(type: "integer", nullable: false),
                    round = table.Column<int>(type: "integer", nullable: false),
                    home_team_id = table.Column<int>(type: "integer", nullable: false),
                    away_team_id = table.Column<int>(type: "integer", nullable: false),
                    kickoff_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    venue_id = table.Column<int>(type: "integer", nullable: false),
                    status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    created_by_id = table.Column<int>(type: "integer", nullable: false),
                    locked_by_id = table.Column<int>(type: "integer", nullable: true),
                    locked_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_matches", x => x.id);
                    table.CheckConstraint("ck_matches_different_teams", "home_team_id <> away_team_id");
                    table.CheckConstraint("ck_matches_locked", "(status = 'PLAYED') = (locked_at IS NOT NULL) AND (locked_at IS NULL) = (locked_by_id IS NULL)");
                    table.CheckConstraint("ck_matches_round", "round > 0");
                    table.CheckConstraint("ck_matches_status_values", "status IN ('SCHEDULED', 'LIVE', 'PLAYED')");
                    table.ForeignKey(
                        name: "fk_matches_competition_teams_competition_id_away_team_id",
                        columns: x => new { x.competition_id, x.away_team_id },
                        principalTable: "competition_teams",
                        principalColumns: new[] { "competition_id", "team_id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_matches_competition_teams_competition_id_home_team_id",
                        columns: x => new { x.competition_id, x.home_team_id },
                        principalTable: "competition_teams",
                        principalColumns: new[] { "competition_id", "team_id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_matches_competitions_competition_id",
                        column: x => x.competition_id,
                        principalTable: "competitions",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_matches_teams_away_team_id",
                        column: x => x.away_team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_matches_teams_home_team_id",
                        column: x => x.home_team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_matches_users_created_by_id",
                        column: x => x.created_by_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_matches_users_locked_by_id",
                        column: x => x.locked_by_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_matches_venues_venue_id",
                        column: x => x.venue_id,
                        principalTable: "venues",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "match_documents",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    match_id = table.Column<int>(type: "integer", nullable: false),
                    type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    file_name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    storage_path = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    uploaded_by_id = table.Column<int>(type: "integer", nullable: false),
                    uploaded_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_match_documents", x => x.id);
                    table.CheckConstraint("ck_match_documents_type_values", "type IN ('MUP')");
                    table.ForeignKey(
                        name: "fk_match_documents_matches_match_id",
                        column: x => x.match_id,
                        principalTable: "matches",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_match_documents_users_uploaded_by_id",
                        column: x => x.uploaded_by_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "match_lineup",
                columns: table => new
                {
                    match_id = table.Column<int>(type: "integer", nullable: false),
                    member_id = table.Column<int>(type: "integer", nullable: false),
                    team_id = table.Column<int>(type: "integer", nullable: false),
                    role = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    shirt_number = table.Column<int>(type: "integer", nullable: true),
                    is_captain = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_match_lineup", x => new { x.match_id, x.member_id });
                    table.UniqueConstraint("ak_match_lineup_match_id_team_id_member_id", x => new { x.match_id, x.team_id, x.member_id });
                    table.CheckConstraint("ck_match_lineup_role_fields", "(role = 'STAFF' AND shirt_number IS NULL AND NOT is_captain) OR (role <> 'STAFF' AND shirt_number IS NOT NULL)");
                    table.CheckConstraint("ck_match_lineup_role_values", "role IN ('STARTER', 'SUBSTITUTE', 'STAFF')");
                    table.CheckConstraint("ck_match_lineup_shirt_number", "shirt_number BETWEEN 1 AND 99");
                    table.ForeignKey(
                        name: "fk_match_lineup_matches_match_id",
                        column: x => x.match_id,
                        principalTable: "matches",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_match_lineup_members_member_id",
                        column: x => x.member_id,
                        principalTable: "members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_match_lineup_teams_team_id",
                        column: x => x.team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "match_officials",
                columns: table => new
                {
                    match_id = table.Column<int>(type: "integer", nullable: false),
                    role = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    user_id = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_match_officials", x => new { x.match_id, x.role });
                    table.CheckConstraint("ck_match_officials_role_values", "role IN ('REFEREE', 'ASSISTANT_1', 'ASSISTANT_2', 'FOURTH_OFFICIAL', 'DELEGATE', 'VAR', 'AVAR')");
                    table.ForeignKey(
                        name: "fk_match_officials_matches_match_id",
                        column: x => x.match_id,
                        principalTable: "matches",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_match_officials_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "match_phases",
                columns: table => new
                {
                    match_id = table.Column<int>(type: "integer", nullable: false),
                    phase = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    started_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ended_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    added_minutes = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_match_phases", x => new { x.match_id, x.phase });
                    table.CheckConstraint("ck_match_phases_added_minutes", "added_minutes >= 0");
                    table.CheckConstraint("ck_match_phases_phase_values", "phase IN ('FIRST_HALF', 'SECOND_HALF')");
                    table.CheckConstraint("ck_match_phases_times", "ended_at >= started_at");
                    table.ForeignKey(
                        name: "fk_match_phases_matches_match_id",
                        column: x => x.match_id,
                        principalTable: "matches",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "match_events",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    match_id = table.Column<int>(type: "integer", nullable: false),
                    team_id = table.Column<int>(type: "integer", nullable: false),
                    member_id = table.Column<int>(type: "integer", nullable: false),
                    related_member_id = table.Column<int>(type: "integer", nullable: true),
                    type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    phase = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    minute = table.Column<int>(type: "integer", nullable: true),
                    added_minute = table.Column<int>(type: "integer", nullable: true),
                    reason = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    note = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    created_by_id = table.Column<int>(type: "integer", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_match_events", x => x.id);
                    table.CheckConstraint("ck_match_events_added_minute", "added_minute > 0");
                    table.CheckConstraint("ck_match_events_minute", "(phase IN ('FIRST_HALF', 'SECOND_HALF') AND minute IS NOT NULL AND minute BETWEEN 0 AND 130) OR (phase IN ('BEFORE_MATCH', 'AFTER_MATCH') AND minute IS NULL AND added_minute IS NULL)");
                    table.CheckConstraint("ck_match_events_outside_play", "phase IN ('FIRST_HALF', 'SECOND_HALF') OR type IN ('YELLOW_CARD', 'RED_CARD')");
                    table.CheckConstraint("ck_match_events_phase_values", "phase IN ('BEFORE_MATCH', 'FIRST_HALF', 'SECOND_HALF', 'AFTER_MATCH')");
                    table.CheckConstraint("ck_match_events_reason", "reason IS NULL OR type IN ('YELLOW_CARD', 'RED_CARD')");
                    table.CheckConstraint("ck_match_events_substitution", "(type = 'SUBSTITUTION') = (related_member_id IS NOT NULL) AND related_member_id IS DISTINCT FROM member_id");
                    table.CheckConstraint("ck_match_events_type_values", "type IN ('GOAL', 'OWN_GOAL', 'PENALTY', 'MISSED_PENALTY', 'YELLOW_CARD', 'RED_CARD', 'SUBSTITUTION')");
                    table.ForeignKey(
                        name: "fk_match_events_match_lineup_match_id_team_id_member_id",
                        columns: x => new { x.match_id, x.team_id, x.member_id },
                        principalTable: "match_lineup",
                        principalColumns: new[] { "match_id", "team_id", "member_id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_match_events_match_lineup_match_id_team_id_related_member_id",
                        columns: x => new { x.match_id, x.team_id, x.related_member_id },
                        principalTable: "match_lineup",
                        principalColumns: new[] { "match_id", "team_id", "member_id" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_match_events_matches_match_id",
                        column: x => x.match_id,
                        principalTable: "matches",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_match_events_users_created_by_id",
                        column: x => x.created_by_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_club_representatives_user_id",
                table: "club_representatives",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_clubs_name",
                table: "clubs",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_competition_teams_team_id",
                table: "competition_teams",
                column: "team_id");

            migrationBuilder.CreateIndex(
                name: "ix_competitions_league_id_season_id",
                table: "competitions",
                columns: new[] { "league_id", "season_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_competitions_season_id",
                table: "competitions",
                column: "season_id");

            migrationBuilder.CreateIndex(
                name: "ix_leagues_name",
                table: "leagues",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_match_documents_match_id",
                table: "match_documents",
                column: "match_id");

            migrationBuilder.CreateIndex(
                name: "ix_match_documents_uploaded_by_id",
                table: "match_documents",
                column: "uploaded_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_match_events_created_by_id",
                table: "match_events",
                column: "created_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_match_events_match_id_team_id_member_id",
                table: "match_events",
                columns: new[] { "match_id", "team_id", "member_id" });

            migrationBuilder.CreateIndex(
                name: "ix_match_events_match_id_team_id_related_member_id",
                table: "match_events",
                columns: new[] { "match_id", "team_id", "related_member_id" });

            migrationBuilder.CreateIndex(
                name: "ix_match_lineup_match_id_team_id_shirt_number",
                table: "match_lineup",
                columns: new[] { "match_id", "team_id", "shirt_number" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_match_lineup_member_id",
                table: "match_lineup",
                column: "member_id");

            migrationBuilder.CreateIndex(
                name: "ix_match_lineup_team_id",
                table: "match_lineup",
                column: "team_id");

            migrationBuilder.CreateIndex(
                name: "ux_match_lineup_captain",
                table: "match_lineup",
                columns: new[] { "match_id", "team_id" },
                unique: true,
                filter: "is_captain");

            migrationBuilder.CreateIndex(
                name: "ix_match_officials_match_id_user_id",
                table: "match_officials",
                columns: new[] { "match_id", "user_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_match_officials_user_id",
                table: "match_officials",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_matches_away_team_id",
                table: "matches",
                column: "away_team_id");

            migrationBuilder.CreateIndex(
                name: "ix_matches_competition_id_away_team_id",
                table: "matches",
                columns: new[] { "competition_id", "away_team_id" });

            migrationBuilder.CreateIndex(
                name: "ix_matches_competition_id_home_team_id",
                table: "matches",
                columns: new[] { "competition_id", "home_team_id" });

            migrationBuilder.CreateIndex(
                name: "ix_matches_created_by_id",
                table: "matches",
                column: "created_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_matches_home_team_id",
                table: "matches",
                column: "home_team_id");

            migrationBuilder.CreateIndex(
                name: "ix_matches_kickoff_at",
                table: "matches",
                column: "kickoff_at");

            migrationBuilder.CreateIndex(
                name: "ix_matches_locked_by_id",
                table: "matches",
                column: "locked_by_id");

            migrationBuilder.CreateIndex(
                name: "ix_matches_venue_id",
                table: "matches",
                column: "venue_id");

            migrationBuilder.CreateIndex(
                name: "ix_referee_unavailability_user_id",
                table: "referee_unavailability",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_seasons_name",
                table: "seasons",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_team_members_member_id",
                table: "team_members",
                column: "member_id");

            migrationBuilder.CreateIndex(
                name: "ix_team_members_team_id_member_id",
                table: "team_members",
                columns: new[] { "team_id", "member_id" },
                unique: true,
                filter: "left_on IS NULL");

            migrationBuilder.CreateIndex(
                name: "ix_teams_club_id_category_name",
                table: "teams",
                columns: new[] { "club_id", "category", "name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_users_email",
                table: "users",
                column: "email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_venues_name_city",
                table: "venues",
                columns: new[] { "name", "city" },
                unique: true);

            // Rucno dodato: periodi nedostupnosti istog sudije ne smeju da se preklapaju.
            migrationBuilder.Sql("""
                ALTER TABLE referee_unavailability
                ADD CONSTRAINT ex_referee_unavailability_overlap
                EXCLUDE USING gist (user_id WITH =, daterange(date_from, date_to, '[]') WITH &&);
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "club_representatives");

            migrationBuilder.DropTable(
                name: "match_documents");

            migrationBuilder.DropTable(
                name: "match_events");

            migrationBuilder.DropTable(
                name: "match_officials");

            migrationBuilder.DropTable(
                name: "match_phases");

            migrationBuilder.DropTable(
                name: "referee_unavailability");

            migrationBuilder.DropTable(
                name: "team_members");

            migrationBuilder.DropTable(
                name: "match_lineup");

            migrationBuilder.DropTable(
                name: "matches");

            migrationBuilder.DropTable(
                name: "members");

            migrationBuilder.DropTable(
                name: "competition_teams");

            migrationBuilder.DropTable(
                name: "users");

            migrationBuilder.DropTable(
                name: "venues");

            migrationBuilder.DropTable(
                name: "competitions");

            migrationBuilder.DropTable(
                name: "teams");

            migrationBuilder.DropTable(
                name: "leagues");

            migrationBuilder.DropTable(
                name: "seasons");

            migrationBuilder.DropTable(
                name: "clubs");
        }
    }
}
