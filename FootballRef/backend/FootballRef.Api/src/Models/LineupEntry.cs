namespace FootballRef.Api.Models;

// Jedan clan tima u postavi za jedan mec. Broj dresa je kopija iz tog trenutka.
public class LineupEntry
{
    public int MatchId { get; set; }
    public Match Match { get; set; } = null!;
    public int MemberId { get; set; }
    public Member Member { get; set; } = null!;
    public int TeamId { get; set; }
    public Team Team { get; set; } = null!;
    public LineupRole Role { get; set; }
    public int? ShirtNumber { get; set; } // strucni stab nema broj
    public bool IsCaptain { get; set; }
}
