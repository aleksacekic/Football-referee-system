namespace FootballRef.Api.Models;

public class Match
{
    public int Id { get; set; }
    public int CompetitionId { get; set; }
    public Competition Competition { get; set; } = null!;
    public int Round { get; set; }
    public int HomeTeamId { get; set; }
    public Team HomeTeam { get; set; } = null!;
    public int AwayTeamId { get; set; }
    public Team AwayTeam { get; set; } = null!;
    public DateTime KickoffAt { get; set; } // UTC
    public int VenueId { get; set; }
    public Venue Venue { get; set; } = null!;
    public MatchStatus Status { get; set; } = MatchStatus.Scheduled;
    public int CreatedById { get; set; }
    public User CreatedBy { get; set; } = null!;
    public int? LockedById { get; set; } // ko je i kada zakljucao mec (PLAYED)
    public User? LockedBy { get; set; }
    public DateTime? LockedAt { get; set; }
    public string? RefereeNote { get; set; } // napomena za zapisnik, upisuje se pri zakljucavanju

    public List<MatchOfficial> Officials { get; set; } = [];
    public List<LineupEntry> Lineup { get; set; } = [];
    public List<MatchEvent> Events { get; set; } = [];
    public List<MatchPhase> Phases { get; set; } = [];
    public List<MatchDocument> Documents { get; set; } = [];
}
