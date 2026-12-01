namespace FootballRef.Api.Models;

public class CompetitionTeam
{
    public int CompetitionId { get; set; }
    public Competition Competition { get; set; } = null!;
    public int TeamId { get; set; }
    public Team Team { get; set; } = null!;
}
