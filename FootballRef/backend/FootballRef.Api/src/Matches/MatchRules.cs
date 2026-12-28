using System.Text.Json;
using FootballRef.Api.Models;

namespace FootballRef.Api.Matches;

public enum PlayerState { OnPitch, Bench, SubbedOut, SentOff }

public enum GameStep { StartFirstHalf, EndFirstHalf, StartSecondHalf, EndGame, Lock }

public record Score(int Home, int Away);

// Pravila meca, bez baze i HTTP-a. Rezultat, stanje igraca i sledeci korak se
// uvek racunaju iz postave, dogadjaja i faza; nigde se ne cuvaju.
public static class MatchRules
{
    // Trajanje poluvremena zavisi od kategorije; oba tima na mecu su iste kategorije.
    public static int GetHalfLength(Match match) => match.HomeTeam.Category switch
    {
        TeamCategory.Pioneer => 40,
        TeamCategory.Petlic => 35,
        _ => 45,
    };

    public static readonly EventType[] ScoringTypes = [EventType.Goal, EventType.Penalty, EventType.OwnGoal];

    public static bool IsCard(EventType type) => type is EventType.YellowCard or EventType.RedCard;

    // Pre meca -> po poluvremenu i minutu -> posle meca. Novi dogadjaj (Id 0) je poslednji u svom minutu.
    public static List<MatchEvent> InOrder(IEnumerable<MatchEvent> events) => events
        .OrderBy(e => e.Phase)
        .ThenBy(e => e.Minute ?? 0)
        .ThenBy(e => e.AddedMinute ?? 0)
        .ThenBy(e => e.Id == 0 ? int.MaxValue : e.Id)
        .ToList();

    // throughPhase: rezultat zakljucno sa tim poluvremenom (null = ceo mec).
    public static Score GetScore(Match match, EventPhase? throughPhase = null)
    {
        var goals = match.Events
            .Where(e => ScoringTypes.Contains(e.Type) && (throughPhase is null || e.Phase <= throughPhase))
            .ToList();
        var home = goals.Count(e => IsHomeGoal(match, e));
        return new Score(home, goals.Count - home);
    }

    // Rezultat posle svakog gola, po Id-ju dogadjaja (za tok meca i zapisnik).
    public static Dictionary<int, Score> GetScoresAfterGoals(Match match)
    {
        var score = new Score(0, 0);
        var scores = new Dictionary<int, Score>();
        foreach (var goal in InOrder(match.Events).Where(e => ScoringTypes.Contains(e.Type)))
        {
            score = IsHomeGoal(match, goal) ? score with { Home = score.Home + 1 } : score with { Away = score.Away + 1 };
            scores[goal.Id] = score;
        }
        return scores;
    }

    // Autogol se racuna protivniku.
    public static bool IsHomeGoal(Match match, MatchEvent goal) =>
        (goal.TeamId == match.HomeTeamId) != (goal.Type == EventType.OwnGoal);

    // Npr. 45+2'
    public static string FormatMinute(MatchEvent e) => $"{e.Minute}{(e.AddedMinute is null ? "" : $"+{e.AddedMinute}")}'";

    // Sledeci korak sudije; null = mec je zakljucan.
    public static GameStep? GetNextStep(Match match)
    {
        if (match.Status == MatchStatus.Played) return null;
        var first = match.Phases.FirstOrDefault(p => p.Phase == HalfType.FirstHalf);
        var second = match.Phases.FirstOrDefault(p => p.Phase == HalfType.SecondHalf);

        if (first is null) return GameStep.StartFirstHalf;
        if (first.EndedAt is null) return GameStep.EndFirstHalf;
        if (second is null) return GameStep.StartSecondHalf;
        if (second.EndedAt is null) return GameStep.EndGame;
        return GameStep.Lock;
    }

    // Drugi zuti znaci iskljucenje, bez posebno upisanog crvenog kartona.
    public static HashSet<int> GetSecondYellowIds(Match match) => InOrder(match.Events)
        .Where(e => e.Type == EventType.YellowCard)
        .GroupBy(e => e.MemberId)
        .SelectMany(cards => cards.Skip(1).Take(1))
        .Select(e => e.Id)
        .ToHashSet();

    // Sluzbena lica timova su ovde samo ako su iskljucena.
    public static Dictionary<int, PlayerState> GetPlayerStates(Match match) => Replay(match, match.Events).States;

    // Poruka o gresci ako dogadjaj (nov ili izmenjen) nije moguc, inace null.
    // Ponovo se prolazi kroz ceo mec, pa naknadno upisan dogadjaj ne moze da pokvari kasnije.
    public static string? ValidateEvent(Match match, MatchEvent e)
    {
        var member = match.Lineup.FirstOrDefault(x => x.MemberId == e.MemberId);
        if (member is null) return "The member is not in the lineup of this match.";

        if (IsCard(e.Type))
        {
            if (string.IsNullOrWhiteSpace(e.Reason)) return "A reason is required for a card.";
        }
        else
        {
            if (member.Role == LineupRole.Staff) return "Team officials can only receive cards.";
            if (e.Reason is not null) return "A reason can only be given for a card.";
        }

        if ((e.Type == EventType.Substitution) != (e.RelatedMemberId is not null))
            return "A substitution needs the player going off.";

        if (GetPhaseError(match, e) is { } phaseError) return phaseError;

        return GetReplayError(match, match.Events.Where(x => x != e).Append(e), e);
    }

    // Brisanje ne sme da pokvari druge dogadjaje, npr. izmena posle koje je taj igrac dao gol.
    public static string? ValidateRemoval(Match match, MatchEvent e) =>
        GetReplayError(match, match.Events.Where(x => x != e), e);

    private static string? GetReplayError(Match match, IEnumerable<MatchEvent> events, MatchEvent changed)
    {
        var (_, error, failed) = Replay(match, events);
        // Ako smeta neki drugi dogadjaj, korisnik mora da zna koji.
        return failed is null || failed == changed ? error : $"This conflicts with the {Describe(failed)}. {error}";
    }

    // Npr. "yellow card at 45+2'" ili "red card before the match".
    private static string Describe(MatchEvent e)
    {
        var name = JsonNamingPolicy.SnakeCaseLower.ConvertName(e.Type.ToString()).Replace('_', ' ');
        return e.Phase switch
        {
            EventPhase.BeforeMatch => $"{name} before the match",
            EventPhase.AfterMatch => $"{name} after the match",
            _ => $"{name} at {FormatMinute(e)}",
        };
    }

    private static string? GetPhaseError(Match match, MatchEvent e)
    {
        var inPlay = e.Phase is EventPhase.FirstHalf or EventPhase.SecondHalf;
        if (!inPlay)
        {
            if (!IsCard(e.Type)) return "Before and after the match only cards can be given.";
            if (e.Minute is not null || e.AddedMinute is not null) return "There is no minute before or after the match.";
            if (e.Phase == EventPhase.AfterMatch && GetNextStep(match) != GameStep.Lock) return "The match has not ended yet.";
            return null;
        }

        if (e.Minute is null) return "Minute is required.";
        var half = e.Phase == EventPhase.FirstHalf ? HalfType.FirstHalf : HalfType.SecondHalf;
        if (match.Phases.All(p => p.Phase != half)) return "That half has not started yet.";
        var length = GetHalfLength(match);
        if (half == HalfType.FirstHalf && e.Minute > length)
            return $"First half minutes go up to {length}; use added time after that.";
        if (half == HalfType.SecondHalf && (e.Minute <= length || e.Minute > 2 * length))
            return $"Second half minutes are {length + 1} to {2 * length}; use added time after that.";
        if (e.AddedMinute is not null && e.Minute % length != 0)
            return $"Added time is only possible in minute {length} or {2 * length}.";
        return null;
    }

    // Error i Failed: prva greska i dogadjaj na kom je nastala.
    private static (Dictionary<int, PlayerState> States, string? Error, MatchEvent? Failed) Replay(Match match, IEnumerable<MatchEvent> events)
    {
        var states = match.Lineup
            .Where(x => x.Role != LineupRole.Staff)
            .ToDictionary(x => x.MemberId, x => x.Role == LineupRole.Starter ? PlayerState.OnPitch : PlayerState.Bench);
        var booked = new HashSet<int>(); // vec imaju jedan zuti
        string? error = null;
        MatchEvent? failed = null;

        PlayerState? StateOf(int memberId) => states.TryGetValue(memberId, out var state) ? state : null;

        foreach (var e in InOrder(events))
        {
            var hadError = error is not null;
            switch (e.Type)
            {
                case EventType.Substitution:
                    if (StateOf(e.MemberId) != PlayerState.Bench)
                        error ??= "The player coming on must be on the bench at that minute.";
                    if (StateOf(e.RelatedMemberId!.Value) != PlayerState.OnPitch)
                        error ??= "The player going off must be on the pitch at that minute.";
                    states[e.MemberId] = PlayerState.OnPitch;
                    states[e.RelatedMemberId.Value] = PlayerState.SubbedOut;
                    break;

                case EventType.YellowCard:
                case EventType.RedCard:
                    if (StateOf(e.MemberId) == PlayerState.SentOff) error ??= "This team member was already sent off.";
                    if (e.Type == EventType.RedCard || !booked.Add(e.MemberId)) states[e.MemberId] = PlayerState.SentOff;
                    break;

                default:
                    if (StateOf(e.MemberId) != PlayerState.OnPitch)
                        error ??= "The player must be on the pitch at that minute.";
                    break;
            }
            if (!hadError && error is not null) failed = e;
        }

        return (states, error, failed);
    }
}
