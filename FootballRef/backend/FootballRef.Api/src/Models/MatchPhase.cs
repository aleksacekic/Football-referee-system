namespace FootballRef.Api.Models;

public class MatchPhase
{
    public int MatchId { get; set; }
    public Match Match { get; set; } = null!;
    public HalfType Phase { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime? EndedAt { get; set; }
    public int? AddedMinutes { get; set; }
}
