namespace FootballRef.Api.Models;

public class Season
{
    public int Id { get; set; }
    public required string Name { get; set; } // npr. "2026/27"
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }

    public List<Competition> Competitions { get; set; } = [];
}
