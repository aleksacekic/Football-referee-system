using System.ComponentModel.DataAnnotations;
using FootballRef.Api.Auth;
using FootballRef.Api.Data;
using FootballRef.Api.Matches;
using FootballRef.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FootballRef.Api.Controllers;

public record SituationRequest(
    [Required(ErrorMessage = "Enter the minute of every situation.")]
    [Range(1, 130, ErrorMessage = "The minute of a situation can be from 1 to 130.")] int? Minute,
    [Required(ErrorMessage = "Describe every situation, or remove it.")]
    [MaxLength(500, ErrorMessage = "The description of a situation can have up to 500 characters.")] string? Description);

public record RatingRequest([Required] AssessmentCriterion? Criterion, Rating? Rating);

public record AssessmentSectionRequest(
    [Required] AssessmentSection? Section,
    [MaxLength(4000, ErrorMessage = "Notes can have up to 4000 characters.")] string? Notes,
    [MaxLength(50, ErrorMessage = "One part can have up to 50 situations.")] List<SituationRequest>? Situations,
    List<RatingRequest>? Ratings);

// Ceo izvestaj odjednom: sto nije poslato, brise se. Submit: false cuva nacrt, true salje i zakljucava.
public record SaveAssessmentRequest(
    [Range(AssessmentRules.MinMark, AssessmentRules.MaxMark, ErrorMessage = "The mark can be from 6.0 to 10.0.")] decimal? Mark,
    [Range(AssessmentRules.MinMark, AssessmentRules.MaxMark, ErrorMessage = "The mark without clear error can be from 6.0 to 10.0.")]
    decimal? MarkWithoutError,
    MatchDifficulty? Difficulty,
    [Required] List<AssessmentSectionRequest>? Sections,
    bool Submit);

// Delegatova ocena i izvestaj o jednom sluzbenom licu. Ko sta sme je u MatchAccess.
[ApiController]
[Route("api/matches/{matchId:int}/officials/{userId:int}/assessment")]
public class AssessmentsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<AssessmentResponse>> Get(int matchId, int userId)
    {
        var match = await db.Matches.AsNoTracking().VisibleTo(User)
            .Include(m => m.Officials).ThenInclude(o => o.Assessment)
            .FirstOrDefaultAsync(m => m.Id == matchId);
        if (match?.Officials.FirstOrDefault(o => o.UserId == userId) is not { } official) return NotFound();
        if (!MatchAccess.CanSeeAssessment(match, official, User)) return Forbid();

        var canEdit = MatchAccess.CanAssess(match, official, User);
        if (official.Assessment is null && !canEdit) return NotFound();

        var assessment = await db.Assessments.AsNoTracking()
            .Include(a => a.Author).Include(a => a.Notes).Include(a => a.Situations).Include(a => a.Ratings)
            .AsSplitQuery()
            .FirstOrDefaultAsync(a => a.MatchId == matchId && a.Role == official.Role);
        return AssessmentResponse.From(official.Role, assessment, canEdit);
    }

    [HttpPut]
    public async Task<ActionResult<AssessmentResponse>> Save(int matchId, int userId, SaveAssessmentRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        // Zakljucava red meca, da se poslat izvestaj ne prepise nacrtom sa drugog uredjaja.
        await db.Database.ExecuteSqlAsync($"SELECT 1 FROM matches WHERE id = {matchId} FOR UPDATE");
        var match = await db.Matches.VisibleTo(User)
            .Include(m => m.Officials).ThenInclude(o => o.Assessment)
            .FirstOrDefaultAsync(m => m.Id == matchId);
        if (match?.Officials.FirstOrDefault(o => o.UserId == userId) is not { } official) return NotFound();
        if (!MatchAccess.IsDelegate(match, User)) return Forbid();
        if (!MatchAccess.CanAssess(match, official, User)) return Error(StatusCodes.Status409Conflict, WhyNotAssessable(match, official));

        // Delovi se uvek pisu iznova, pa stari prvo odlaze.
        var role = official.Role;
        await db.AssessmentNotes.Where(x => x.MatchId == matchId && x.Role == role).ExecuteDeleteAsync();
        await db.AssessmentSituations.Where(x => x.MatchId == matchId && x.Role == role).ExecuteDeleteAsync();
        await db.AssessmentRatings.Where(x => x.MatchId == matchId && x.Role == role).ExecuteDeleteAsync();

        var assessment = official.Assessment ??= new Assessment { MatchId = matchId, Role = role };
        Apply(request, assessment);
        if (AssessmentRules.Validate(assessment, request.Submit) is { } error) return Error(StatusCodes.Status400BadRequest, error);

        assessment.AuthorId = User.GetUserId();
        if (request.Submit) assessment.SubmittedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return await Get(matchId, userId);
    }

    private static string WhyNotAssessable(Match match, MatchOfficial official)
    {
        if (match.Status != MatchStatus.Played) return "Officials can be assessed once the match is locked.";
        return official.Assessment?.SubmittedAt is not null
            ? "This assessment is submitted and can no longer be changed."
            : "This official is not assessed.";
    }

    private static void Apply(SaveAssessmentRequest request, Assessment assessment)
    {
        assessment.Mark = request.Mark;
        assessment.MarkWithoutError = request.MarkWithoutError;
        assessment.Difficulty = request.Difficulty;
        foreach (var part in request.Sections!)
        {
            var section = part.Section!.Value;
            if (!string.IsNullOrWhiteSpace(part.Notes))
                assessment.Notes.Add(new AssessmentNote { Section = section, Text = part.Notes.Trim() });
            assessment.Situations.AddRange((part.Situations ?? []).Select(s => new AssessmentSituation
            {
                Section = section, Minute = s.Minute!.Value, Description = s.Description!.Trim(),
            }));
            assessment.Ratings.AddRange((part.Ratings ?? []).Where(r => r.Rating is not null).Select(r => new AssessmentRating
            {
                Criterion = r.Criterion!.Value, Rating = r.Rating!.Value,
            }));
        }
    }

    private ObjectResult Error(int status, string message) => Problem(statusCode: status, detail: message);
}
