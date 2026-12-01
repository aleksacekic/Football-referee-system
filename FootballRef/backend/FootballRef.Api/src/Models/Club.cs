namespace FootballRef.Api.Models;

public class Club
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string ShortName { get; set; }
    public string? LogoPath { get; set; }

    public List<Team> Teams { get; set; } = [];
    public List<ClubRepresentative> Representatives { get; set; } = [];
}
