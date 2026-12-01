namespace FootballRef.Api.Models;

// Selekcija jednog kluba (seniori, omladinci, kadeti...).
public class Team
{
    public int Id { get; set; }
    public int ClubId { get; set; }
    public Club Club { get; set; } = null!;
    public TeamCategory Category { get; set; }
    public required string Name { get; set; }

    public List<TeamMember> Members { get; set; } = [];
}
