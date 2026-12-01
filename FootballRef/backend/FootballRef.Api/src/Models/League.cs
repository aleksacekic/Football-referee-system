namespace FootballRef.Api.Models;

public class League
{
    public int Id { get; set; }
    public required string Name { get; set; }

    public List<Competition> Competitions { get; set; } = [];
}
