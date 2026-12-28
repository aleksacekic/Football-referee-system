using FootballRef.Api.Models;

namespace FootballRef.Api.Matches;

public record RoleCountResponse(OfficialRole Role, int Matches);

// SentOff: direktni crveni i drugi zuti. Penalties: dosudjeni, i pogodjeni i promaseni.
public record RefereeCountsResponse(int YellowCards, int SentOff, int Penalties);

// AsReferee: null ako te sezone nijednom nije bio glavni sudija.
public record OfficialStatisticsResponse(
    int UserId, string Name, int Matches, IReadOnlyList<RoleCountResponse> Roles,
    RefereeCountsResponse? AsReferee, int Kilometers, decimal Amount);

public record SeasonStatisticsResponse(string Season, IReadOnlyList<OfficialStatisticsResponse> Officials);

public static class Statistics
{
    // matches: odigrani mecevi; includeUser: cija statistika sme da se vidi. Najnovija sezona je prva.
    public static List<SeasonStatisticsResponse> Build(IEnumerable<Match> matches, Func<int, bool> includeUser) => matches
        .GroupBy(m => m.Competition.SeasonId)
        .Select(g => (g.First().Competition.Season, Matches: g.ToList()))
        .OrderByDescending(x => x.Season.StartDate)
        .Select(x => new SeasonStatisticsResponse(
            x.Season.Name,
            x.Matches.SelectMany(m => m.Officials.Where(o => includeUser(o.UserId)))
                .GroupBy(o => o.UserId)
                .Select(official => ToOfficial(official.ToList()))
                .OrderBy(o => o.Name, StringComparer.Ordinal)
                .ToList()))
        .ToList();

    // assignments: uloge jednog sluzbenog lica na mecevima te sezone
    private static OfficialStatisticsResponse ToOfficial(List<MatchOfficial> assignments)
    {
        var user = assignments[0].User;
        var mileage = assignments.Select(Mileage.From).OfType<MileageResponse>().ToList();
        // Kartoni i penali su odluke glavnog sudije, pa se drugima ne racunaju.
        var refereed = assignments.Where(o => o.Role == OfficialRole.Referee).Select(o => o.Match).ToList();

        return new OfficialStatisticsResponse(
            user.Id, $"{user.FirstName} {user.LastName}", assignments.Count,
            assignments.GroupBy(o => o.Role).OrderBy(g => g.Key).Select(g => new RoleCountResponse(g.Key, g.Count())).ToList(),
            refereed.Count == 0 ? null : CountDecisions(refereed),
            mileage.Sum(x => x.Kilometers), mileage.Sum(x => x.Amount));
    }

    private static RefereeCountsResponse CountDecisions(List<Match> matches)
    {
        int Count(params EventType[] types) => matches.Sum(m => m.Events.Count(e => types.Contains(e.Type)));
        return new RefereeCountsResponse(
            Count(EventType.YellowCard),
            Count(EventType.RedCard) + matches.Sum(m => MatchRules.GetSecondYellowIds(m).Count),
            Count(EventType.Penalty, EventType.MissedPenalty));
    }
}
