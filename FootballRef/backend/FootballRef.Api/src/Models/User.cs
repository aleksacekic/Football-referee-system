namespace FootballRef.Api.Models;

public class User
{
    public int Id { get; set; }
    public required string Email { get; set; } // uvek malim slovima
    public required string PasswordHash { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public string? Phone { get; set; }
    public string? PhotoPath { get; set; }
    public UserRole Role { get; set; }
    public bool IsActive { get; set; } = true; // nalog se ne brise, samo deaktivira
    public DateTime CreatedAt { get; set; }

    public List<RefereeUnavailability> Unavailabilities { get; set; } = [];
    public List<ClubRepresentative> RepresentedClubs { get; set; } = [];
}
