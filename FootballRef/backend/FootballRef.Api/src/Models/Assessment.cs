namespace FootballRef.Api.Models;

// Delegatova ocena i izvestaj o jednom sluzbenom licu na mecu. Delove izvestaja odredjuje AssessmentRules.
public class Assessment
{
    public int MatchId { get; set; }
    public OfficialRole Role { get; set; }
    public MatchOfficial Official { get; set; } = null!;
    public int AuthorId { get; set; }
    public User Author { get; set; } = null!;
    public decimal? Mark { get; set; } // konacna ocena; u nacrtu moze da fali
    public decimal? MarkWithoutError { get; set; } // kolika bi ocena bila bez ocigledne greske; samo ako je bilo greske
    public MatchDifficulty? Difficulty { get; set; } // u nacrtu moze da fali
    public DateTime? SubmittedAt { get; set; } // null = nacrt; poslat izvestaj se vise ne menja

    public List<AssessmentNote> Notes { get; set; } = [];
    public List<AssessmentSituation> Situations { get; set; } = [];
    public List<AssessmentRating> Ratings { get; set; } = [];
}
