using System.ComponentModel.DataAnnotations;
using FootballRef.Api.Auth;
using FootballRef.Api.Data;
using FootballRef.Api.Matches;
using FootballRef.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FootballRef.Api.Controllers;

// Isti podaci za nov dogadjaj i za izmenu postojeceg.
public record MatchEventRequest(
    [Required] EventType? Type,
    [Required] EventPhase? Phase,
    [Required] int? MemberId,
    int? RelatedMemberId,
    [Range(1, 130)] int? Minute,
    [Range(1, 30)] int? AddedMinute,
    [MaxLength(200)] string? Reason,
    [MaxLength(1000)] string? Note);

// Step: korak koji klijent misli da je sledeci; tako dupli klik ne preskoci korak.
// Note: napomena za zapisnik, samo uz zakljucavanje, jer posle njega mec ne moze da se menja.
public record RunStepRequest(
    [Required] GameStep? Step,
    [MaxLength(2000, ErrorMessage = "The note can have up to 2000 characters.")] string? Note);

// Kilometers: ukupno, tamo i nazad; null brise unos.
public record SetMileageRequest(
    [Range(1, Mileage.MaxKilometers, ErrorMessage = "Enter a number of kilometers from 1 to 2000.")] int? Kilometers);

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

    // Za kalendar na telefonu. Ako se termin promeni, fajl se preuzima ponovo.
    [HttpGet("{id:int}/calendar.ics")]
    public async Task<IActionResult> GetCalendar(int id)
    {
        var match = await WithDetails(db.Matches.AsNoTracking().VisibleTo(User)).FirstOrDefaultAsync(m => m.Id == id);
        return match is null ? NotFound() : File(MatchCalendar.Create(match), MatchCalendar.ContentType, $"match-{id}.ics");
    }

    // Zbir po sezonama, samo iz odigranih meceva: svako vidi svoj, a admin sve.
    [HttpGet("statistics")]
    public async Task<List<SeasonStatisticsResponse>> GetStatistics()
    {
        var matches = await db.Matches.AsNoTracking().VisibleTo(User)
            .Where(m => m.Status == MatchStatus.Played)
            .Include(m => m.Competition).ThenInclude(c => c.Season)
            .Include(m => m.Officials).ThenInclude(o => o.User)
            .Include(m => m.Events)
            .AsSplitQuery()
            .ToListAsync();
        return Statistics.Build(matches, userId => MatchAccess.CanSeePrivate(userId, User));
    }

    // Zapisnik postoji tek kad je mec zakljucan, pa se posle ne menja.
    [HttpGet("{id:int}/report.pdf")]
    public async Task<IActionResult> GetReport(int id)
    {
        var match = await WithDetails(db.Matches.AsNoTracking().VisibleTo(User))
            .Include(m => m.LockedBy)
            .FirstOrDefaultAsync(m => m.Id == id);
        if (match is null) return NotFound();
        if (match.Status != MatchStatus.Played)
            return Error(StatusCodes.Status409Conflict, "The report is available once the match is locked.");
        return File(MatchReport.Create(match), MatchReport.ContentType, $"match-report-{id}.pdf");
    }

    [HttpPut("{id:int}/mileage")]
    public async Task<ActionResult<MatchResponse>> SetMileage(int id, SetMileageRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        var match = await LoadLockedAsync(id);
        if (match is null) return NotFound();
        var official = match.Officials.FirstOrDefault(o => o.UserId == User.GetUserId());
        if (official is null) return Forbid(); // admin vidi tudje kilometre, ali ih ne upisuje
        if (!MatchAccess.CanEditMileage(match, official, User))
            return Error(StatusCodes.Status409Conflict, "Mileage can be entered once the match is played.");

        Mileage.Set(official, request.Kilometers);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return await Get(id);
    }

    [HttpPost("{id:int}/events")]
    public async Task<ActionResult<MatchResponse>> AddEvent(int id, MatchEventRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        var match = await LoadLockedAsync(id);
        if (match is null) return NotFound();
        if (CheckEditable(match) is { } denied) return denied;

        var newEvent = new MatchEvent { MatchId = id, CreatedById = User.GetUserId() };
        if (Apply(request, newEvent, match) is { } error) return Error(StatusCodes.Status400BadRequest, error);

        db.MatchEvents.Add(newEvent);
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return await Get(id);
    }

    [HttpPut("{id:int}/events/{eventId:int}")]
    public async Task<ActionResult<MatchResponse>> UpdateEvent(int id, int eventId, MatchEventRequest request)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        var match = await LoadLockedAsync(id);
        if (match is null) return NotFound();
        if (CheckEditable(match) is { } denied) return denied;
        if (match.Events.FirstOrDefault(e => e.Id == eventId) is not { } existing) return EventNotFound();

        if (Apply(request, existing, match) is { } error) return Error(StatusCodes.Status400BadRequest, error);

        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return await Get(id);
    }

    [HttpDelete("{id:int}/events/{eventId:int}")]
    public async Task<ActionResult<MatchResponse>> DeleteEvent(int id, int eventId)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        var match = await LoadLockedAsync(id);
        if (match is null) return NotFound();
        if (CheckEditable(match) is { } denied) return denied;
        if (match.Events.FirstOrDefault(e => e.Id == eventId) is not { } existing) return EventNotFound();

        if (MatchRules.ValidateRemoval(match, existing) is { } error) return Error(StatusCodes.Status400BadRequest, error);

        db.MatchEvents.Remove(existing);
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
        if (request.Note is not null && request.Step != GameStep.Lock)
            return Error(StatusCodes.Status400BadRequest, "A note can only be added when the match is locked.");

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
                match.RefereeNote = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();
                break;
        }

        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return await Get(id);
    }

    // Zajednicka provera za dodavanje, izmenu i brisanje dogadjaja; null = sme.
    private ActionResult? CheckEditable(Match match)
    {
        if (match.Status == MatchStatus.Played) return Error(StatusCodes.Status409Conflict, "The match is locked.");
        return MatchAccess.CanEdit(match, User) ? null : Forbid();
    }

    // Upisuje podatke iz zahteva u dogadjaj i proverava pravila. Vraca poruku o gresci ili null.
    private static string? Apply(MatchEventRequest request, MatchEvent e, Match match)
    {
        e.TeamId = match.Lineup.FirstOrDefault(x => x.MemberId == request.MemberId)?.TeamId ?? 0;
        e.MemberId = request.MemberId!.Value;
        e.RelatedMemberId = request.RelatedMemberId;
        e.Type = request.Type!.Value;
        e.Phase = request.Phase!.Value;
        e.Minute = request.Minute;
        e.AddedMinute = request.AddedMinute;
        e.Reason = string.IsNullOrWhiteSpace(request.Reason) ? null : request.Reason.Trim();
        e.Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();

        if (e.RelatedMemberId is { } relatedId && match.Lineup.All(x => x.MemberId != relatedId || x.TeamId != e.TeamId))
            return "Both players must be from the same team.";
        return MatchRules.ValidateEvent(match, e);
    }

    private ObjectResult EventNotFound() =>
        Error(StatusCodes.Status404NotFound, "This action no longer exists. Refresh the page.");

    private void StartHalf(Match match, HalfType half, DateTime now) =>
        db.MatchPhases.Add(new MatchPhase { MatchId = match.Id, Phase = half, StartedAt = now });

    private static void EndHalf(Match match, HalfType half, DateTime now)
    {
        var phase = match.Phases.First(p => p.Phase == half);
        phase.EndedAt = now;
        phase.AddedMinutes = Math.Max(0, (int)(now - phase.StartedAt).TotalMinutes - MatchRules.GetHalfLength(match));
    }

    // Zakljucava red meca dok traje transakcija, da dva zahteva ne menjaju isti mec istovremeno.
    private async Task<Match?> LoadLockedAsync(int id)
    {
        await db.Database.ExecuteSqlAsync($"SELECT 1 FROM matches WHERE id = {id} FOR UPDATE");
        return await db.Matches.VisibleTo(User)
            .Include(m => m.HomeTeam) // kategorija odredjuje trajanje poluvremena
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
        .Include(m => m.Officials).ThenInclude(o => o.Assessment)
        .Include(m => m.Lineup).ThenInclude(x => x.Member)
        .Include(m => m.Events)
        .Include(m => m.Phases)
        .AsSplitQuery();

    private ObjectResult Error(int status, string message) => Problem(statusCode: status, detail: message);
}
