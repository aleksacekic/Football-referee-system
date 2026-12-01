namespace FootballRef.Api.Models;

// Igrac ili clan strucnog staba.
public class Member
{
    public int Id { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public DateOnly? BirthDate { get; set; }
    public MemberType Type { get; set; }
    public PlayerPosition? Position { get; set; } // samo igraci
    public StaffRole? StaffRole { get; set; } // samo strucni stab

    public List<TeamMember> Teams { get; set; } = [];
}
