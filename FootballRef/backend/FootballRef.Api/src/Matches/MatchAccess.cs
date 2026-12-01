using System.Security.Claims;
using FootballRef.Api.Auth;
using FootballRef.Api.Models;

namespace FootballRef.Api.Matches;

// Ko sta sme na mecu. Zakljucan mec (PLAYED) ne menja niko, ni admin.
public static class MatchAccess
{
    // Admin vidi sve meceve, ostali samo one na kojima su sluzbeno lice.
    public static IQueryable<Match> VisibleTo(this IQueryable<Match> matches, ClaimsPrincipal user)
    {
        if (user.IsInRole(nameof(UserRole.Admin))) return matches;
        var userId = user.GetUserId();
        return matches.Where(m => m.Officials.Any(o => o.UserId == userId));
    }

    public static bool CanEdit(Match match, ClaimsPrincipal user)
    {
        if (match.Status == MatchStatus.Played) return false;
        return user.IsInRole(nameof(UserRole.Admin)) || RoleOf(match, user) is OfficialRole.Referee or OfficialRole.Delegate;
    }

    // Zakljucava samo glavni sudija; ostale korake sme svako ko sme da menja mec.
    public static bool CanRunNextStep(Match match, ClaimsPrincipal user) => MatchRules.GetNextStep(match) switch
    {
        null => false,
        GameStep.Lock => RoleOf(match, user) == OfficialRole.Referee,
        _ => CanEdit(match, user),
    };

    private static OfficialRole? RoleOf(Match match, ClaimsPrincipal user)
    {
        var userId = user.GetUserId();
        return match.Officials.FirstOrDefault(o => o.UserId == userId)?.Role;
    }
}
