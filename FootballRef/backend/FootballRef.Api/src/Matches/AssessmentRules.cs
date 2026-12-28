using FootballRef.Api.Models;

namespace FootballRef.Api.Matches;

// Beleske ima svaki deo izvestaja; situacije po minutima i stavke sa +, 0, - samo neki.
// NotesRequired: bez tih beleski izvestaj ne moze da se posalje.
public record AssessmentPart(AssessmentSection Section, bool HasSituations = false, bool NotesRequired = false)
{
    public AssessmentCriterion[] Criteria { get; init; } = [];
}

// Obrazac po kom delegat ocenjuje i pravila za njegovo slanje.
public static class AssessmentRules
{
    public const double MinMark = 6;
    public const double MaxMark = 10;

    private static readonly AssessmentPart[] RefereeParts =
    [
        new(AssessmentSection.General),
        new(AssessmentSection.MatchControl, HasSituations: true),
        new(AssessmentSection.DisciplinaryControl, HasSituations: true),
        new(AssessmentSection.PhysicalCondition, HasSituations: true)
        {
            Criteria =
            [
                AssessmentCriterion.CloseToPlay, AssessmentCriterion.DiagonalMovement, AssessmentCriterion.ReadyToAct,
                AssessmentCriterion.EntersPenaltyArea, AssessmentCriterion.RestartPositioning,
            ],
        },
        new(AssessmentSection.Teamwork),
        new(AssessmentSection.Personality),
        new(AssessmentSection.FinalConclusion, NotesRequired: true),
        new(AssessmentSection.PositivePoints),
        new(AssessmentSection.PointsForImprovement),
    ];

    private static readonly AssessmentPart[] AssistantParts =
    [
        new(AssessmentSection.General, NotesRequired: true),
        new(AssessmentSection.Performance, HasSituations: true)
        {
            Criteria =
            [
                AssessmentCriterion.OffsideDecisions, AssessmentCriterion.AssistantPositioning, AssessmentCriterion.RefereeTeamwork,
                AssessmentCriterion.NearbyFouls, AssessmentCriterion.RestartControl,
            ],
        },
    ];

    private static readonly AssessmentPart[] FourthOfficialParts = [new(AssessmentSection.General, NotesRequired: true)];

    // Prazno: ta uloga se ne ocenjuje (delegat, VAR).
    public static IReadOnlyList<AssessmentPart> GetParts(OfficialRole role) => role switch
    {
        OfficialRole.Referee => RefereeParts,
        OfficialRole.Assistant1 or OfficialRole.Assistant2 => AssistantParts,
        OfficialRole.FourthOfficial => FourthOfficialParts,
        _ => [],
    };

    // Vraca poruku o gresci ili null. Nacrt moze da bude nepotpun, poslat izvestaj ne.
    public static string? Validate(Assessment assessment, bool submit)
    {
        var parts = GetParts(assessment.Role);
        var criteria = parts.SelectMany(p => p.Criteria).ToList();

        if (new[] { assessment.Mark, assessment.MarkWithoutError }.Any(m => m is { } mark && decimal.Round(mark, 1) != mark))
            return "The mark can have one decimal, for example 8.4.";
        if (assessment.MarkWithoutError <= assessment.Mark)
            return "The mark without clear error must be higher than the final mark.";
        if (assessment.Notes.Any(n => parts.All(p => p.Section != n.Section))
            || assessment.Situations.Any(s => !parts.Any(p => p.Section == s.Section && p.HasSituations))
            || assessment.Ratings.Any(r => !criteria.Contains(r.Criterion)))
            return "This part does not belong to the assessment.";
        if (assessment.Notes.GroupBy(n => n.Section).Any(g => g.Count() > 1)
            || assessment.Ratings.GroupBy(r => r.Criterion).Any(g => g.Count() > 1))
            return "The same part was sent twice.";

        if (!submit) return null;
        if (assessment.Mark is null) return "Enter the mark before you submit.";
        if (assessment.Difficulty is null) return "Choose the difficulty of the match before you submit.";
        if (assessment.Ratings.Count < criteria.Count) return "Choose +, 0 or − for every item before you submit.";
        var hasRequiredNotes = parts.Where(p => p.NotesRequired).All(p => assessment.Notes.Any(n => n.Section == p.Section));
        return hasRequiredNotes ? null : "Write the required notes before you submit.";
    }
}
