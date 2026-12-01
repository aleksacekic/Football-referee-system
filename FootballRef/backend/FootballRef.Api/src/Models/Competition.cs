namespace FootballRef.Api.Models;

// Jedna liga u jednoj sezoni.
public class Competition
{
    public int Id { get; set; }
    public int LeagueId { get; set; }
    public League League { get; set; } = null!;
    public int SeasonId { get; set; }
    public Season Season { get; set; } = null!;

    public List<CompetitionTeam> Teams { get; set; } = [];
    public List<Match> Matches { get; set; } = [];
}
