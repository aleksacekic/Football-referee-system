namespace FootballRef.Api.Models;

public class ClubRepresentative
{
    public int ClubId { get; set; }
    public Club Club { get; set; } = null!;
    public int UserId { get; set; }
    public User User { get; set; } = null!;
}
