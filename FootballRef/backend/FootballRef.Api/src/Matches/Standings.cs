using FootballRef.Api.Models;

namespace FootballRef.Api.Matches;

public record StandingResponse(
    int Position, int TeamId, string TeamName, string ShortName, string? Logo,
    int Played, int Won, int Drawn, int Lost, int GoalsFor, int GoalsAgainst, int Points);

public record CompetitionStandingsResponse(int CompetitionId, string Name, IReadOnlyList<StandingResponse> Standings);

public static class Standings
{
    // matches: odigrani mecevi takmicenja, sa golovima
    public static CompetitionStandingsResponse Build(Competition competition, IEnumerable<Match> matches)
    {
        var results = matches.SelectMany(m =>
        {
            var score = MatchRules.GetScore(m);
            return new[] { (m.HomeTeamId, For: score.Home, Against: score.Away), (m.AwayTeamId, For: score.Away, Against: score.Home) };
        }).ToLookup(r => r.Item1);

        var rows = competition.Teams.Select(t =>
        {
            var team = results[t.TeamId].ToList();
            var won = team.Count(r => r.For > r.Against);
            var drawn = team.Count(r => r.For == r.Against);
            return new StandingResponse(0, t.TeamId, t.Team.Name, t.Team.Club.ShortName, t.Team.Club.LogoPath,
                team.Count, won, drawn, team.Count - won - drawn, team.Sum(r => r.For), team.Sum(r => r.Against), won * 3 + drawn);
        })
        // bodovi -> gol-razlika -> vise datih golova -> ime
        .OrderByDescending(r => r.Points)
        .ThenByDescending(r => r.GoalsFor - r.GoalsAgainst)
        .ThenByDescending(r => r.GoalsFor)
        .ThenBy(r => r.TeamName, StringComparer.Ordinal)
        .Select((r, i) => r with { Position = i + 1 })
        .ToList();

        return new CompetitionStandingsResponse(competition.Id, $"{competition.League.Name} {competition.Season.Name}", rows);
    }
}
