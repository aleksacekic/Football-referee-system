using System.ComponentModel.DataAnnotations;
using FootballRef.Api.Auth;
using FootballRef.Api.Data;
using FootballRef.Api.Matches;
using FootballRef.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FootballRef.Api.Controllers;

public record CreateEventRequest(
    [Required] EventType? Type,
    [Required] EventPhase? Phase,
    [Required] int? MemberId,
    int? RelatedMemberId,
    [Range(1, 130)] int? Minute,
    [Range(1, 30)] int? AddedMinute,
    [MaxLength(200)] string? Reason,
    [MaxLength(1000)] string? Note);

// Korak koji klijent misli da je sledeci; tako dupli klik ne preskoci korak.
public record RunStepRequest([Required] GameStep? Step);

[ApiController]
[Route("api/matches")]
public class MatchesController(AppDbContext db) : ControllerBase
{
    // Mecevi na kojima je prijavljeni korisnik sluzbeno lice (admin: svi).
    [HttpGet]
    public async Task<List<MatchResponse>> GetAll()
    {
        var matches = await WithDetails(db.Matches.AsNoTracking().VisibleTo(User)).OrderBy(m => m.KickoffAt).ToListAsync();
        return matches.Select(m => MatchResponse.From(m, User)).ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<MatchResponse>> Get(int id)
    {
        var match = await WithDetails(db.Matches.AsNoTracking().VisibleTo(User)).FirstOrDefaultAsync(m => m.Id == id);
        return match is null ? NotFound() : MatchResponse.From(match, User);
    }

    [HttpPost("{id:int}/events")]
    public async Task<ActionResult<MatchResponse>> AddEvent(int id, CreateEventRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        var match = await LoadLockedAsync(id);
        if (match is null) return NotFound();
        if (match.Status == MatchStatus.Played) return Error(StatusCodes.Status409Conflict, "The match is locked.");
        if (!MatchAccess.CanEdit(match, User)) return Forbid();

        var newEvent = new MatchEvent
        {
            MatchId = id,
            TeamId = match.Lineup.FirstOrDefault(x => x.MemberId == request.MemberId)?.TeamId ?? 0,
            MemberId = request.MemberId!.Value,
            RelatedMemberId = request.RelatedMemberId,
            Type = request.Type!.Value,
            Phase = request.Phase!.Value,
            Minute = request.Minute,
            AddedMinute = request.AddedMinute,
            Reason = string.IsNullOrWhiteSpace(request.Reason) ? null : request.Reason.Trim(),
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
            CreatedById = User.GetUserId(),
        };

        if (newEvent.RelatedMemberId is { } relatedId
            && match.Lineup.All(x => x.MemberId != relatedId || x.TeamId != newEvent.TeamId))
            return Error(StatusCodes.Status400BadRequest, "Both players must be from the same team.");
        if (MatchRules.ValidateNewEvent(match, newEvent) is { } error)
            return Error(StatusCodes.Status400BadRequest, error);

        db.MatchEvents.Add(newEvent);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return await Get(id);
    }

    [HttpPost("{id:int}/steps")]
    public async Task<ActionResult<MatchResponse>> RunStep(int id, RunStepRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        var match = await LoadLockedAsync(id);
        if (match is null) return NotFound();
        if (MatchRules.GetNextStep(match) != request.Step)
            return Error(StatusCodes.Status409Conflict, "The match has changed in the meantime. Refresh the page.");
        if (!MatchAccess.CanRunNextStep(match, User)) return Forbid();

        var now = DateTime.UtcNow;
        switch (request.Step)
        {
            case GameStep.StartFirstHalf:
                match.Status = MatchStatus.Live;
                StartHalf(match, HalfType.FirstHalf, now);
                break;
            case GameStep.EndFirstHalf:
                EndHalf(match, HalfType.FirstHalf, now);
                break;
            case GameStep.StartSecondHalf:
                StartHalf(match, HalfType.SecondHalf, now);
                break;
            case GameStep.EndGame:
                EndHalf(match, HalfType.SecondHalf, now);
                break;
            case GameStep.Lock:
                match.Status = MatchStatus.Played;
                match.LockedAt = now;
                match.LockedById = User.GetUserId();
                break;
        }

        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return await Get(id);
    }

    private void StartHalf(Match match, HalfType half, DateTime now) =>
        db.MatchPhases.Add(new MatchPhase { MatchId = match.Id, Phase = half, StartedAt = now });

    private static void EndHalf(Match match, HalfType half, DateTime now)
    {
        var phase = match.Phases.First(p => p.Phase == half);
        phase.EndedAt = now;
        phase.AddedMinutes = Math.Max(0, (int)(now - phase.StartedAt).TotalMinutes - MatchRules.HalfLengthMinutes);
    }

    // Zakljucava red meca dok traje transakcija, da dva zahteva ne menjaju isti mec istovremeno.
    private async Task<Match?> LoadLockedAsync(int id)
    {
        await db.Database.ExecuteSqlAsync($"SELECT 1 FROM matches WHERE id = {id} FOR UPDATE");
        return await db.Matches.VisibleTo(User)
            .Include(m => m.Officials).Include(m => m.Lineup).Include(m => m.Events).Include(m => m.Phases)
            .AsSplitQuery()
            .FirstOrDefaultAsync(m => m.Id == id);
    }

    private static IQueryable<Match> WithDetails(IQueryable<Match> matches) => matches
        .Include(m => m.Competition).ThenInclude(c => c.League)
        .Include(m => m.Competition).ThenInclude(c => c.Season)
        .Include(m => m.HomeTeam).ThenInclude(t => t.Club)
        .Include(m => m.AwayTeam).ThenInclude(t => t.Club)
        .Include(m => m.Venue)
        .Include(m => m.Officials).ThenInclude(o => o.User)
        .Include(m => m.Lineup).ThenInclude(x => x.Member)
        .Include(m => m.Events)
        .Include(m => m.Phases)
        .AsSplitQuery();

    private ObjectResult Error(int status, string message) => Problem(statusCode: status, detail: message);
}
