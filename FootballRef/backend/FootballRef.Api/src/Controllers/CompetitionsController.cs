using FootballRef.Api.Data;
using FootballRef.Api.Matches;
using FootballRef.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FootballRef.Api.Controllers;

public record RecentMatchResponse(
    int MatchId, DateTime KickoffAt, string Opponent, bool IsHome, int GoalsFor, int GoalsAgainst);

[ApiController]
public class CompetitionsController(AppDbContext db) : ControllerBase
{
    // Tabele svih takmicenja, najnovija sezona prva.
    [HttpGet("api/standings")]
    public async Task<List<CompetitionStandingsResponse>> GetStandings()
    {
        var competitions = await db.Competitions.AsNoTracking()
            .Include(c => c.League)
            .Include(c => c.Season)
            .Include(c => c.Teams).ThenInclude(t => t.Team).ThenInclude(t => t.Club)
            .AsSplitQuery()
            .OrderByDescending(c => c.Season.StartDate).ThenBy(c => c.League.Name)
            .ToListAsync();
        var matches = (await PlayedWithGoals().ToListAsync()).ToLookup(m => m.CompetitionId);

        return competitions.Select(c => Standings.Build(c, matches[c.Id])).ToList();
    }

    // Poslednjih pet odigranih meceva tima, najnoviji prvi.
    [HttpGet("api/teams/{teamId:int}/recent-matches")]
    public async Task<List<RecentMatchResponse>> GetRecentMatches(int teamId)
    {
        var matches = await PlayedWithGoals()
            .Include(m => m.HomeTeam).Include(m => m.AwayTeam)
            .Where(m => m.HomeTeamId == teamId || m.AwayTeamId == teamId)
            .OrderByDescending(m => m.KickoffAt)
            .Take(5)
            .ToListAsync();

        return matches.Select(m =>
        {
            var isHome = m.HomeTeamId == teamId;
            var score = MatchRules.GetScore(m);
            return new RecentMatchResponse(m.Id, m.KickoffAt, (isHome ? m.AwayTeam : m.HomeTeam).Name, isHome,
                isHome ? score.Home : score.Away, isHome ? score.Away : score.Home);
        }).ToList();
    }

    private IQueryable<Match> PlayedWithGoals() => db.Matches.AsNoTracking()
        .Where(m => m.Status == MatchStatus.Played)
        .Include(m => m.Events.Where(e => MatchRules.ScoringTypes.Contains(e.Type)));
}
