using System.Security.Claims;
using FootballRef.Api.Models;

namespace FootballRef.Api.Matches;

public record OfficialResponse(int UserId, OfficialRole Role, string Name);

public record PhaseResponse(HalfType Phase, DateTime StartedAt, DateTime? EndedAt, int? AddedMinutes, Score? Score);

public record LineupMemberResponse(
    int MemberId, string Name, LineupRole Role, int? ShirtNumber, bool IsCaptain, StaffRole? StaffRole, PlayerState? State);

public record EventResponse(
    int Id, int TeamId, int MemberId, int? RelatedMemberId, EventType Type, EventPhase Phase,
    int? Minute, int? AddedMinute, string? Reason, string? Note);

public record MatchTeamResponse(
    int TeamId, string Name, string ShortName, string? Logo, IReadOnlyList<LineupMemberResponse> Lineup);

public record MatchResponse(
    int Id, MatchStatus Status, DateTime KickoffAt, int Round, string Competition, string Venue,
    MatchTeamResponse Home, MatchTeamResponse Away, Score Score,
    IReadOnlyList<OfficialResponse> Officials, IReadOnlyList<PhaseResponse> Phases, IReadOnlyList<EventResponse> Events,
    GameStep? NextStep, bool CanEdit, bool CanRunNextStep)
{
    public static MatchResponse From(Match match, ClaimsPrincipal user)
    {
        var states = MatchRules.GetPlayerStates(match);

        MatchTeamResponse ToTeam(Team team) => new(
            team.Id, team.Name, team.Club.ShortName, team.Club.LogoPath,
            match.Lineup
                .Where(x => x.TeamId == team.Id)
                .OrderBy(x => x.Role).ThenBy(x => x.ShirtNumber).ThenBy(x => x.MemberId)
                .Select(x => new LineupMemberResponse(
                    x.MemberId, $"{x.Member.FirstName} {x.Member.LastName}", x.Role, x.ShirtNumber, x.IsCaptain,
                    x.Member.StaffRole, states.TryGetValue(x.MemberId, out var state) ? state : null))
                .ToList());

        return new MatchResponse(
            match.Id, match.Status, match.KickoffAt, match.Round,
            $"{match.Competition.League.Name} {match.Competition.Season.Name}",
            $"{match.Venue.Name}, {match.Venue.City}",
            ToTeam(match.HomeTeam), ToTeam(match.AwayTeam), MatchRules.GetScore(match),
            match.Officials.OrderBy(o => o.Role)
                .Select(o => new OfficialResponse(o.UserId, o.Role, $"{o.User.FirstName} {o.User.LastName}")).ToList(),
            match.Phases.OrderBy(p => p.Phase)
                .Select(p => new PhaseResponse(p.Phase, p.StartedAt, p.EndedAt, p.AddedMinutes,
                    p.EndedAt is null ? null : MatchRules.GetScore(match, p.Phase == HalfType.FirstHalf ? EventPhase.FirstHalf : EventPhase.SecondHalf)))
                .ToList(),
            MatchRules.InOrder(match.Events)
                .Select(e => new EventResponse(e.Id, e.TeamId, e.MemberId, e.RelatedMemberId, e.Type, e.Phase,
                    e.Minute, e.AddedMinute, e.Reason, e.Note)).ToList(),
            MatchRules.GetNextStep(match), MatchAccess.CanEdit(match, user), MatchAccess.CanRunNextStep(match, user));
    }
}
