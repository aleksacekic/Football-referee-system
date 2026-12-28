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

    // Telefone vide samo sluzbena lica tog meca i admin.
    public static bool CanSeePhones(Match match, ClaimsPrincipal user) =>
        user.IsInRole(nameof(UserRole.Admin)) || RoleOf(match, user) is not null;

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

    // Kilometre i statistiku vidi samo to sluzbeno lice i admin.
    public static bool CanSeePrivate(int officialUserId, ClaimsPrincipal user) =>
        user.IsInRole(nameof(UserRole.Admin)) || officialUserId == user.GetUserId();

    // Svako upisuje samo svoje kilometre, i to za odigran mec: tu se zapisnik ne menja.
    public static bool CanEditMileage(Match match, MatchOfficial official, ClaimsPrincipal user) =>
        match.Status == MatchStatus.Played && official.UserId == user.GetUserId();

    public static bool IsDelegate(Match match, ClaimsPrincipal user) => RoleOf(match, user) == OfficialRole.Delegate;

    // Ocenjuje samo delegat tog meca, kad je mec zakljucan, i to dok ocenu ne posalje.
    public static bool CanAssess(Match match, MatchOfficial official, ClaimsPrincipal user) =>
        match.Status == MatchStatus.Played && IsDelegate(match, user)
        && AssessmentRules.GetParts(official.Role).Count > 0 && official.Assessment?.SubmittedAt is null;

    // Nacrt vidi samo delegat, a poslatu ocenu jos i taj sudija i admin. Ostali na mecu je ne vide.
    public static bool CanSeeAssessment(Match match, MatchOfficial official, ClaimsPrincipal user) =>
        IsDelegate(match, user) || (official.Assessment?.SubmittedAt is not null && CanSeePrivate(official.UserId, user));

    private static OfficialRole? RoleOf(Match match, ClaimsPrincipal user)
    {
        var userId = user.GetUserId();
        return match.Officials.FirstOrDefault(o => o.UserId == userId)?.Role;
    }
}
