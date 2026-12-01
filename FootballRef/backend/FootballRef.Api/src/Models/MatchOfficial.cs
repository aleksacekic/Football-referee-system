namespace FootballRef.Api.Models;

public class MatchOfficial
{
    public int MatchId { get; set; }
    public Match Match { get; set; } = null!;
    public OfficialRole Role { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
}
