using FootballRef.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FootballRef.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<RefereeUnavailability> RefereeUnavailability => Set<RefereeUnavailability>();
    public DbSet<Club> Clubs => Set<Club>();
    public DbSet<ClubRepresentative> ClubRepresentatives => Set<ClubRepresentative>();
    public DbSet<Team> Teams => Set<Team>();
    public DbSet<Member> Members => Set<Member>();
    public DbSet<TeamMember> TeamMembers => Set<TeamMember>();
    public DbSet<League> Leagues => Set<League>();
    public DbSet<Season> Seasons => Set<Season>();
    public DbSet<Competition> Competitions => Set<Competition>();
    public DbSet<CompetitionTeam> CompetitionTeams => Set<CompetitionTeam>();
    public DbSet<Venue> Venues => Set<Venue>();
    public DbSet<Match> Matches => Set<Match>();
    public DbSet<MatchOfficial> MatchOfficials => Set<MatchOfficial>();
    public DbSet<LineupEntry> MatchLineup => Set<LineupEntry>();
    public DbSet<MatchEvent> MatchEvents => Set<MatchEvent>();
    public DbSet<MatchPhase> MatchPhases => Set<MatchPhase>();
    public DbSet<MatchDocument> MatchDocuments => Set<MatchDocument>();
    public DbSet<Assessment> Assessments => Set<Assessment>();
    public DbSet<AssessmentNote> AssessmentNotes => Set<AssessmentNote>();
    public DbSet<AssessmentSituation> AssessmentSituations => Set<AssessmentSituation>();
    public DbSet<AssessmentRating> AssessmentRatings => Set<AssessmentRating>();
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configuration)
    {
        configuration.Properties<string>().HaveMaxLength(200);
    }

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.HasPostgresExtension("btree_gist"); // za zabranu preklapanja perioda

        // ---------- nalozi ----------
        b.Entity<User>(e =>
        {
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.CreatedAt).HasDefaultValueSql("now()");
            e.ToTable(t => t.HasCheckConstraint("ck_users_email_lowercase", "email = lower(email)"));
        });

        // Zabrana preklapanja (EXCLUDE) je u migraciji, EF je ne podrzava direktno.
        b.Entity<RefereeUnavailability>(e =>
            e.ToTable(t => t.HasCheckConstraint("ck_referee_unavailability_dates", "date_to >= date_from")));

        b.Entity<ClubRepresentative>().HasKey(x => new { x.ClubId, x.UserId });
        b.Entity<DataProtectionKey>().Property(x => x.Xml).HasMaxLength(4000);

        // ---------- klubovi i takmicenja ----------
        b.Entity<Club>().HasIndex(x => x.Name).IsUnique();
        b.Entity<Team>().HasIndex(x => new { x.ClubId, x.Category, x.Name }).IsUnique();

        b.Entity<Member>(e => e.ToTable(t => t.HasCheckConstraint(
            "ck_members_type_fields",
            "(type = 'PLAYER' AND staff_role IS NULL) OR (type = 'STAFF' AND position IS NULL AND staff_role IS NOT NULL)")));

        b.Entity<TeamMember>(e =>
        {
            // clan moze da se vrati u tim, ali ne moze biti dvaput aktivan u istom
            e.HasIndex(x => new { x.TeamId, x.MemberId }).IsUnique().HasFilter("left_on IS NULL");
            e.ToTable(t =>
            {
                t.HasCheckConstraint("ck_team_members_dates", "left_on >= joined_on");
                t.HasCheckConstraint("ck_team_members_shirt_number", "shirt_number BETWEEN 1 AND 99");
            });
        });

        b.Entity<League>().HasIndex(x => x.Name).IsUnique();

        b.Entity<Season>(e =>
        {
            e.HasIndex(x => x.Name).IsUnique();
            e.ToTable(t => t.HasCheckConstraint("ck_seasons_dates", "end_date > start_date"));
        });

        b.Entity<Competition>().HasIndex(x => new { x.LeagueId, x.SeasonId }).IsUnique();
        b.Entity<CompetitionTeam>().HasKey(x => new { x.CompetitionId, x.TeamId });
        b.Entity<Venue>().HasIndex(x => new { x.Name, x.City }).IsUnique();

        // ---------- mecevi ----------
        b.Entity<Match>(e =>
        {
            // oba tima moraju biti u tom takmicenju
            e.HasOne<CompetitionTeam>().WithMany().HasForeignKey(x => new { x.CompetitionId, x.HomeTeamId });
            e.HasOne<CompetitionTeam>().WithMany().HasForeignKey(x => new { x.CompetitionId, x.AwayTeamId });
            e.HasOne(x => x.HomeTeam).WithMany().HasForeignKey(x => x.HomeTeamId);
            e.HasOne(x => x.AwayTeam).WithMany().HasForeignKey(x => x.AwayTeamId);
            e.HasOne(x => x.CreatedBy).WithMany().HasForeignKey(x => x.CreatedById);
            e.HasOne(x => x.LockedBy).WithMany().HasForeignKey(x => x.LockedById);
            e.HasIndex(x => x.KickoffAt);
            e.Property(x => x.RefereeNote).HasMaxLength(2000);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("ck_matches_different_teams", "home_team_id <> away_team_id");
                t.HasCheckConstraint("ck_matches_round", "round > 0");
                t.HasCheckConstraint(
                    "ck_matches_locked",
                    "(status = 'PLAYED') = (locked_at IS NOT NULL) AND (locked_at IS NULL) = (locked_by_id IS NULL)");
                t.HasCheckConstraint("ck_matches_referee_note", "referee_note IS NULL OR status = 'PLAYED'");
            });
        });

        b.Entity<MatchOfficial>(e =>
        {
            e.HasKey(x => new { x.MatchId, x.Role });
            e.HasIndex(x => new { x.MatchId, x.UserId }).IsUnique();
            e.Property(x => x.RatePerKm).HasPrecision(8, 2);
            e.ToTable(t => t.HasCheckConstraint(
                "ck_match_officials_mileage",
                "(kilometers IS NULL) = (rate_per_km IS NULL) AND kilometers > 0 AND rate_per_km > 0"));
        });

        b.Entity<LineupEntry>(e =>
        {
            e.HasKey(x => new { x.MatchId, x.MemberId });
            e.HasAlternateKey(x => new { x.MatchId, x.TeamId, x.MemberId }); // na ovo pokazuju dogadjaji
            e.HasIndex(x => new { x.MatchId, x.TeamId, x.ShirtNumber }).IsUnique();
            e.HasIndex(x => new { x.MatchId, x.TeamId }).IsUnique().HasFilter("is_captain")
                .HasDatabaseName("ux_match_lineup_captain");
            e.ToTable("match_lineup", t =>
            {
                t.HasCheckConstraint(
                    "ck_match_lineup_role_fields",
                    "(role = 'STAFF' AND shirt_number IS NULL AND NOT is_captain) OR (role <> 'STAFF' AND shirt_number IS NOT NULL)");
                t.HasCheckConstraint("ck_match_lineup_shirt_number", "shirt_number BETWEEN 1 AND 99");
            });
        });

        b.Entity<MatchEvent>(e =>
        {
            // oba clana moraju biti u postavi istog meca, za isti tim
            e.HasOne(x => x.Member).WithMany()
                .HasForeignKey(x => new { x.MatchId, x.TeamId, x.MemberId })
                .HasPrincipalKey(x => new { x.MatchId, x.TeamId, x.MemberId });
            e.HasOne(x => x.RelatedMember).WithMany()
                .HasForeignKey(x => new { x.MatchId, x.TeamId, x.RelatedMemberId })
                .HasPrincipalKey(x => new { x.MatchId, x.TeamId, x.MemberId });
            e.HasOne(x => x.CreatedBy).WithMany().HasForeignKey(x => x.CreatedById);
            e.Property(x => x.Note).HasMaxLength(1000);
            e.Property(x => x.CreatedAt).HasDefaultValueSql("now()");
            e.ToTable(t =>
            {
                t.HasCheckConstraint(
                    "ck_match_events_substitution",
                    "(type = 'SUBSTITUTION') = (related_member_id IS NOT NULL) AND related_member_id IS DISTINCT FROM member_id");
                t.HasCheckConstraint(
                    "ck_match_events_minute",
                    "(phase IN ('FIRST_HALF', 'SECOND_HALF') AND minute IS NOT NULL AND minute BETWEEN 0 AND 130) " +
                    "OR (phase IN ('BEFORE_MATCH', 'AFTER_MATCH') AND minute IS NULL AND added_minute IS NULL)");
                t.HasCheckConstraint("ck_match_events_added_minute", "added_minute > 0");
                t.HasCheckConstraint(
                    "ck_match_events_outside_play",
                    "phase IN ('FIRST_HALF', 'SECOND_HALF') OR type IN ('YELLOW_CARD', 'RED_CARD')");
                t.HasCheckConstraint(
                    "ck_match_events_reason",
                    "reason IS NULL OR type IN ('YELLOW_CARD', 'RED_CARD')");
            });
        });

        b.Entity<MatchPhase>(e =>
        {
            e.HasKey(x => new { x.MatchId, x.Phase });
            e.ToTable(t =>
            {
                t.HasCheckConstraint("ck_match_phases_times", "ended_at >= started_at");
                t.HasCheckConstraint("ck_match_phases_added_minutes", "added_minutes >= 0");
            });
        });

        b.Entity<MatchDocument>(e =>
        {
            e.HasOne(x => x.UploadedBy).WithMany().HasForeignKey(x => x.UploadedById);
            e.Property(x => x.StoragePath).HasMaxLength(500);
            e.Property(x => x.UploadedAt).HasDefaultValueSql("now()");
        });

        // ---------- ocene delegata ----------
        b.Entity<Assessment>(e =>
        {
            e.HasKey(x => new { x.MatchId, x.Role });
            e.HasOne(x => x.Official).WithOne(x => x.Assessment).HasForeignKey<Assessment>(x => new { x.MatchId, x.Role });
            e.HasOne(x => x.Author).WithMany().HasForeignKey(x => x.AuthorId);
            e.HasMany(x => x.Notes).WithOne().HasForeignKey(x => new { x.MatchId, x.Role });
            e.HasMany(x => x.Situations).WithOne().HasForeignKey(x => new { x.MatchId, x.Role });
            e.HasMany(x => x.Ratings).WithOne().HasForeignKey(x => new { x.MatchId, x.Role });
            e.Property(x => x.Mark).HasPrecision(3, 1);
            e.Property(x => x.MarkWithoutError).HasPrecision(3, 1);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("ck_assessments_mark", "mark BETWEEN 6 AND 10");
                t.HasCheckConstraint("ck_assessments_mark_without_error", "mark_without_error <= 10 AND mark_without_error > coalesce(mark, 5.9)");
                t.HasCheckConstraint("ck_assessments_submitted", "submitted_at IS NULL OR (mark IS NOT NULL AND difficulty IS NOT NULL)");
            });
        });

        b.Entity<AssessmentNote>(e =>
        {
            e.HasKey(x => new { x.MatchId, x.Role, x.Section });
            e.Property(x => x.Text).HasMaxLength(4000);
        });

        b.Entity<AssessmentSituation>(e =>
        {
            e.Property(x => x.Description).HasMaxLength(500);
            e.ToTable(t => t.HasCheckConstraint("ck_assessment_situations_minute", "minute BETWEEN 1 AND 130"));
        });

        b.Entity<AssessmentRating>().HasKey(x => new { x.MatchId, x.Role, x.Criterion });

        EnumMapping.Apply(b);

        // Nista se ne brise lancano: red na koji neko pokazuje ne moze da se obrise.
        foreach (var fk in b.Model.GetEntityTypes().SelectMany(t => t.GetForeignKeys()))
            fk.DeleteBehavior = DeleteBehavior.Restrict;
    }
}
