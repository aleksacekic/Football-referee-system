namespace FootballRef.Api.Models;

public class MatchEvent
{
    public int Id { get; set; }
    public int MatchId { get; set; }
    public Match Match { get; set; } = null!;
    public int TeamId { get; set; } // tim clana na kog se dogadjaj odnosi
    public int MemberId { get; set; } // kod izmene: ko ULAZI
    public LineupEntry Member { get; set; } = null!;
    public int? RelatedMemberId { get; set; } // samo izmena: ko IZLAZI
    public LineupEntry? RelatedMember { get; set; }
    public EventType Type { get; set; }
    public EventPhase Phase { get; set; }
    public int? Minute { get; set; } // null pre i posle meca
    public int? AddedMinute { get; set; } // 45+2 -> Minute 45, AddedMinute 2
    public string? Reason { get; set; } // samo kartoni
    public string? Note { get; set; }
    public int CreatedById { get; set; }
    public User CreatedBy { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
}
