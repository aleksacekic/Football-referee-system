namespace FootballRef.Api.Models;

// Pripadnost clana timu kroz vreme; LeftOn = null znaci da je i dalje u timu.
public class TeamMember
{
    public int Id { get; set; }
    public int TeamId { get; set; }
    public Team Team { get; set; } = null!;
    public int MemberId { get; set; }
    public Member Member { get; set; } = null!;
    public int? ShirtNumber { get; set; }
    public DateOnly JoinedOn { get; set; }
    public DateOnly? LeftOn { get; set; }
}
