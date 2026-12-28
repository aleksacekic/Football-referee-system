namespace FootballRef.Api.Models;

// Ocena +, 0 ili - za jednu stavku izvestaja.
public class AssessmentRating
{
    public int MatchId { get; set; }
    public OfficialRole Role { get; set; }
    public AssessmentCriterion Criterion { get; set; }
    public Rating Rating { get; set; }
}
