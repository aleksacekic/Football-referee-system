using System.Globalization;
using FootballRef.Api.Models;
using QuestPDF;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace FootballRef.Api.Matches;

// Zapisnik zakljucanog meca kao PDF. Pravi se iz baze pri svakom preuzimanju i nigde se ne cuva.
public static class MatchReport
{
    public const string ContentType = "application/pdf";

    private const string Muted = "#5b6472";
    private const string Line = "#cfd5dd";
    private const string Pitch = "#17603a";

    // Font je Lato iz same biblioteke, pa zapisnik izgleda isto na svakom serveru.
    static MatchReport()
    {
        Settings.License = LicenseType.Community;
        // Znak kog nema u fontu (npr. emotikon u napomeni) ne sme da obori ceo zapisnik.
        Settings.ThrowOnMissingTextGlyphs = false;
    }

    // match: sa svim podacima (WithDetails) i sa LockedBy
    public static byte[] Create(Match match) => Document.Create(document => document.Page(page =>
    {
        page.Size(PageSizes.A4);
        page.Margin(1.8f, Unit.Centimetre);
        page.DefaultTextStyle(style => style.FontSize(10).LineHeight(1.25f));

        page.Content().Column(column =>
        {
            column.Spacing(16);
            column.Item().Element(c => AddTitle(c, match));
            column.Item().Element(c => AddScore(c, match));
            column.Item().Element(c => AddFacts(c, match));
            column.Item().Element(c => AddLineups(c, match));
            column.Item().Element(c => AddGoals(c, match));
            column.Item().Element(c => AddCards(c, match));
            column.Item().Element(c => AddSubstitutions(c, match));
            column.Item().Element(c => AddNote(c, match));
        });
        page.Footer().PaddingTop(10).DefaultTextStyle(style => style.FontSize(8.5f).FontColor(Muted)).Row(row =>
        {
            row.RelativeItem().Text($"Locked by {FullName(match.LockedBy!)} on {FormatDateTime(match.LockedAt!.Value)}");
            row.AutoItem().Text(text =>
            {
                text.Span("Page ");
                text.CurrentPageNumber();
                text.Span(" of ");
                text.TotalPages();
            });
        });
    }))
    .WithMetadata(new DocumentMetadata { Title = $"Match report: {match.HomeTeam.Name} - {match.AwayTeam.Name}" })
    .GeneratePdf();

    // ---------- zaglavlje ----------

    private static void AddTitle(IContainer container, Match match) => container.Row(row =>
    {
        row.RelativeItem().Text("Match report").FontSize(18).Bold();
        row.RelativeItem().AlignRight().Column(column =>
        {
            column.Item().AlignRight().Text($"{match.Competition.League.Name} {match.Competition.Season.Name}");
            column.Item().AlignRight().Text($"Round {match.Round}").FontColor(Muted);
        });
    });

    private static void AddScore(IContainer container, Match match)
    {
        var score = MatchRules.GetScore(match);
        var halfTime = MatchRules.GetScore(match, EventPhase.FirstHalf);
        container.BorderTop(2).BorderBottom(2).BorderColor(Pitch).PaddingVertical(12).Row(row =>
        {
            row.RelativeItem().AlignMiddle().AlignRight().Text(match.HomeTeam.Name).FontSize(14).SemiBold();
            row.ConstantItem(130).AlignMiddle().Column(column =>
            {
                column.Item().AlignCenter().Text($"{score.Home} : {score.Away}").FontSize(24).Bold();
                column.Item().AlignCenter().Text($"Half-time {halfTime.Home} : {halfTime.Away}").FontColor(Muted);
            });
            row.RelativeItem().AlignMiddle().Text(match.AwayTeam.Name).FontSize(14).SemiBold();
        });
    }

    // ---------- podaci o mecu ----------

    private static void AddFacts(IContainer container, Match match) => container.Row(row =>
    {
        row.Spacing(24);
        row.RelativeItem().Column(column =>
        {
            AddHeading(column, "Match");
            AddPair(column, "Kick-off", FormatDateTime(match.KickoffAt));
            AddPair(column, "Stadium", $"{match.Venue.Name}, {match.Venue.City}");
            foreach (var phase in match.Phases.OrderBy(p => p.Phase))
                AddPair(column, phase.Phase == HalfType.FirstHalf ? "1st half" : "2nd half",
                    $"{FormatTime(phase.StartedAt)} to {FormatTime(phase.EndedAt!.Value)} (+{phase.AddedMinutes ?? 0} added)");
        });
        row.RelativeItem().Column(column =>
        {
            AddHeading(column, "Match officials");
            foreach (var official in match.Officials.OrderBy(o => o.Role))
                AddPair(column, RoleLabel(official.Role), FullName(official.User));
        });
    });

    private static void AddPair(ColumnDescriptor column, string label, string value) => column.Item().PaddingBottom(2).Row(row =>
    {
        row.ConstantItem(108).Text(label).FontColor(Muted);
        row.RelativeItem().Text(value);
    });

    // ---------- postave ----------

    private static void AddLineups(IContainer container, Match match) => container.Row(row =>
    {
        row.Spacing(24);
        foreach (var team in new[] { match.HomeTeam, match.AwayTeam })
        {
            var members = match.Lineup.Where(x => x.TeamId == team.Id).OrderBy(x => x.ShirtNumber).ThenBy(x => x.MemberId).ToList();
            row.RelativeItem().Column(column =>
            {
                AddHeading(column, team.Name);
                AddMembers(column, "Starting lineup", members.Where(x => x.Role == LineupRole.Starter));
                AddMembers(column, "Substitutes", members.Where(x => x.Role == LineupRole.Substitute));
                AddMembers(column, "Team officials", members.Where(x => x.Role == LineupRole.Staff));
            });
        }
    });

    private static void AddMembers(ColumnDescriptor column, string title, IEnumerable<LineupEntry> members)
    {
        column.Item().PaddingTop(4).PaddingBottom(2).Text(title).FontColor(Muted);
        foreach (var member in members)
        {
            column.Item().Row(row =>
            {
                if (member.Role != LineupRole.Staff) row.ConstantItem(24).Text($"{member.ShirtNumber}").SemiBold();
                var role = member.Member.StaffRole is { } staffRole ? $", {StaffRoleLabel(staffRole)}" : "";
                row.RelativeItem().Text($"{FullName(member.Member)}{(member.IsCaptain ? " (C)" : "")}{role}");
            });
        }
    }

    // ---------- dogadjaji ----------

    private static void AddGoals(IContainer container, Match match)
    {
        var (home, away) = (0, 0);
        var rows = new List<string[]>();
        foreach (var e in EventsOf(match, [.. MatchRules.ScoringTypes, EventType.MissedPenalty]))
        {
            var scored = e.Type != EventType.MissedPenalty;
            if (scored && MatchRules.IsHomeGoal(match, e)) home++;
            else if (scored) away++;
            var kind = e.Type switch
            {
                EventType.Penalty => "Penalty",
                EventType.OwnGoal => "Own goal",
                EventType.MissedPenalty => "Missed penalty",
                _ => "Goal",
            };
            rows.Add([MatchRules.FormatMinute(e), NameOf(match, e.MemberId), TeamOf(match, e), kind, scored ? $"{home} : {away}" : "", e.Note ?? ""]);
        }
        AddTable(container, "Goals and penalties", ["Minute", "Player", "Team", "Type", "Score", "Note"], [1.1f, 2.4f, 2.2f, 1.6f, 0.9f, 2.6f], rows);
    }

    private static void AddCards(IContainer container, Match match)
    {
        var secondYellows = MatchRules.GetSecondYellowIds(match);
        var rows = EventsOf(match, [EventType.YellowCard, EventType.RedCard]).Select(e => new[]
        {
            e.Phase switch
            {
                EventPhase.BeforeMatch => "Before match",
                EventPhase.AfterMatch => "After match",
                _ => MatchRules.FormatMinute(e),
            },
            NameOf(match, e.MemberId),
            TeamOf(match, e),
            e.Type == EventType.RedCard ? "Red card" : secondYellows.Contains(e.Id) ? "Second yellow card" : "Yellow card",
            e.Note is null ? e.Reason! : $"{e.Reason}: {e.Note}",
        }).ToList();
        AddTable(container, "Cards", ["Minute", "Name", "Team", "Card", "Reason"], [1.1f, 2.4f, 2.2f, 1.9f, 3.2f], rows);
    }

    private static void AddSubstitutions(IContainer container, Match match)
    {
        var rows = EventsOf(match, [EventType.Substitution]).Select(e => new[]
        {
            MatchRules.FormatMinute(e), TeamOf(match, e), NameOf(match, e.MemberId), NameOf(match, e.RelatedMemberId!.Value), e.Note ?? "",
        }).ToList();
        AddTable(container, "Substitutions", ["Minute", "Team", "Player in", "Player out", "Note"], [1.1f, 2.2f, 2.4f, 2.4f, 2.7f], rows);
    }

    private static void AddTable(IContainer container, string title, string[] headers, float[] widths, List<string[]> rows) =>
        container.Column(column =>
        {
            AddHeading(column, title);
            if (rows.Count == 0)
            {
                column.Item().Text("None");
                return;
            }
            column.Item().Table(table =>
            {
                table.ColumnsDefinition(columns =>
                {
                    foreach (var width in widths) columns.RelativeColumn(width);
                });
                table.Header(header =>
                {
                    foreach (var text in headers) header.Cell().PaddingBottom(3).PaddingRight(6).Text(text).FontColor(Muted);
                });
                foreach (var cell in rows.SelectMany(row => row))
                    table.Cell().BorderTop(0.5f).BorderColor(Line).PaddingVertical(3).PaddingRight(6).Text(cell);
            });
        });

    // ---------- napomena ----------

    private static void AddNote(IContainer container, Match match) => container.Column(column =>
    {
        AddHeading(column, "Referee's note");
        column.Item().Text(match.RefereeNote ?? "None");
    });

    // ---------- zajednicko ----------

    // Naslov ostaje na istoj strani sa bar jednim redom sadrzaja ispod sebe.
    private static void AddHeading(ColumnDescriptor column, string text) =>
        column.Item().EnsureSpace(50).PaddingBottom(5).Text(text).FontSize(12).SemiBold();

    private static IEnumerable<MatchEvent> EventsOf(Match match, EventType[] types) =>
        MatchRules.InOrder(match.Events).Where(e => types.Contains(e.Type));

    private static string NameOf(Match match, int memberId) => FullName(match.Lineup.First(x => x.MemberId == memberId).Member);

    private static string TeamOf(Match match, MatchEvent e) => (e.TeamId == match.HomeTeamId ? match.HomeTeam : match.AwayTeam).Name;

    private static string FullName(User user) => $"{user.FirstName} {user.LastName}";

    private static string FullName(Member member) => $"{member.FirstName} {member.LastName}";

    private static string FormatDateTime(DateTime utc) =>
        LocalTime.ToLocal(utc).ToString("d MMM yyyy, HH:mm", CultureInfo.InvariantCulture);

    private static string FormatTime(DateTime utc) => LocalTime.ToLocal(utc).ToString("HH:mm", CultureInfo.InvariantCulture);

    // Isti nazivi kao u match-mapper.js.
    private static string RoleLabel(OfficialRole role) => role switch
    {
        OfficialRole.Referee => "Referee",
        OfficialRole.Assistant1 => "1st assistant referee",
        OfficialRole.Assistant2 => "2nd assistant referee",
        OfficialRole.FourthOfficial => "4th official",
        OfficialRole.Delegate => "Delegate",
        OfficialRole.Var => "VAR",
        OfficialRole.Avar => "AVAR",
        _ => role.ToString(),
    };

    private static string StaffRoleLabel(StaffRole role) => role switch
    {
        StaffRole.HeadCoach => "head coach",
        StaffRole.AssistantCoach => "assistant coach",
        StaffRole.GoalkeeperCoach => "goalkeeper coach",
        StaffRole.Physio => "physiotherapist",
        StaffRole.Doctor => "doctor",
        StaffRole.TeamManager => "team manager",
        _ => role.ToString(),
    };
}
