namespace FootballRef.Api.Models;

// Beleske delegata za jedan deo izvestaja.
public class AssessmentNote
{
    public int MatchId { get; set; }
    public OfficialRole Role { get; set; }
    public AssessmentSection Section { get; set; }
    public required string Text { get; set; }
}
