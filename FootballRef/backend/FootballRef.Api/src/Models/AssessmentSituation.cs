namespace FootballRef.Api.Models;

// Konkretna situacija sa meca, npr. 28' "Good decision to award a free kick".
public class AssessmentSituation
{
    public int Id { get; set; }
    public int MatchId { get; set; }
    public OfficialRole Role { get; set; }
    public AssessmentSection Section { get; set; }
    public int Minute { get; set; }
    public required string Description { get; set; }
}
