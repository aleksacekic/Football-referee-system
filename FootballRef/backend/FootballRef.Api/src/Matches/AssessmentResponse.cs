using FootballRef.Api.Models;

namespace FootballRef.Api.Matches;

// Uz sluzbeno lice na mecu. Submitted = false je nacrt i dobija ga samo delegat.
public record AssessmentSummaryResponse(decimal? Mark, bool Submitted);

public record SituationResponse(int Minute, string Description);

public record RatingResponse(AssessmentCriterion Criterion, Rating? Rating);

// Situations, Ratings: null ako ih taj deo nema.
public record AssessmentSectionResponse(
    AssessmentSection Section, string? Notes, bool NotesRequired,
    IReadOnlyList<SituationResponse>? Situations, IReadOnlyList<RatingResponse>? Ratings);

// Uvek nosi sve delove obrasca, i prazne, pa frontend ne mora da zna koji deo sta ima.
public record AssessmentResponse(
    decimal? Mark, decimal? MarkWithoutError, MatchDifficulty? Difficulty, string? Author, DateTime? SubmittedAt, bool CanEdit,
    IReadOnlyList<AssessmentSectionResponse> Sections)
{
    // assessment: null dok delegat jos nista nije sacuvao
    public static AssessmentResponse From(OfficialRole role, Assessment? assessment, bool canEdit) => new(
        assessment?.Mark,
        assessment?.MarkWithoutError,
        assessment?.Difficulty,
        assessment is null ? null : $"{assessment.Author.FirstName} {assessment.Author.LastName}",
        assessment?.SubmittedAt,
        canEdit,
        AssessmentRules.GetParts(role).Select(part => new AssessmentSectionResponse(
            part.Section,
            assessment?.Notes.FirstOrDefault(n => n.Section == part.Section)?.Text,
            part.NotesRequired,
            part.HasSituations
                ? (assessment?.Situations ?? []).Where(s => s.Section == part.Section)
                    .OrderBy(s => s.Minute).ThenBy(s => s.Id)
                    .Select(s => new SituationResponse(s.Minute, s.Description)).ToList()
                : null,
            part.Criteria.Length > 0
                ? part.Criteria.Select(c => new RatingResponse(
                    c, assessment?.Ratings.FirstOrDefault(r => r.Criterion == c)?.Rating)).ToList()
                : null)).ToList());
}
