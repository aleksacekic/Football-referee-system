namespace FootballRef.Api.Models;

public class RefereeUnavailability
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public DateOnly DateFrom { get; set; }
    public DateOnly DateTo { get; set; } // ukljuciv
    public string? Reason { get; set; }
}
