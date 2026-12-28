using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using FootballRef.Api.Data;
using FootballRef.Api.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.DataProtection.KeyManagement;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FootballRef.Api.Auth;

public static class AuthSetup
{
    public const string PasswordRateLimit = "password";

    private const string PasswordStampClaim = "password_stamp";

    public static void AddAppAuth(this IServiceCollection services, IHostEnvironment environment)
    {
        services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();

        services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
        {
            options.Cookie.Name = "footballref";
            options.Cookie.HttpOnly = true; // JavaScript ne moze da ga procita
            options.Cookie.SameSite = SameSiteMode.Strict; // ne salje se sa tudjih sajtova
            options.Cookie.SecurePolicy = environment.IsDevelopment()
                ? CookieSecurePolicy.SameAsRequest
                : CookieSecurePolicy.Always;
            options.ExpireTimeSpan = TimeSpan.FromHours(8);
            options.SlidingExpiration = true;

            // Ovo je API: vraca 401 / 403 umesto preusmeravanja na login stranicu.
            options.Events.OnRedirectToLogin = context => SetStatus(context.Response, StatusCodes.Status401Unauthorized);
            options.Events.OnRedirectToAccessDenied = context => SetStatus(context.Response, StatusCodes.Status403Forbidden);
            options.Events.OnValidatePrincipal = ValidateUserAsync;
        });

        // U razvoju kljucevi ostaju u fajlovima na racunaru.
        if (!environment.IsDevelopment())
        {
            services.AddDataProtection().SetApplicationName("FootballRef");
            services.AddOptions<KeyManagementOptions>()
                .Configure<IServiceScopeFactory>((options, scopes) => options.XmlRepository = new DbKeyRepository(scopes));
        }

        // Sve trazi prijavu, osim onoga sto je izricito [AllowAnonymous].
        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

        // Najvise 10 pokusaja lozinke u minutu po adresi (prijava i promena lozinke).
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(PasswordRateLimit, context => RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
        });
    }

    public static ClaimsPrincipal CreatePrincipal(User user) => new(new ClaimsIdentity(
        [
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Role, user.Role.ToString()),
            new Claim(PasswordStampClaim, GetPasswordStamp(user)),
        ],
        CookieAuthenticationDefaults.AuthenticationScheme));

    public static int GetUserId(this ClaimsPrincipal principal) =>
        int.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // Otisak hesa lozinke. Menja se sa lozinkom, pa prijave sa starom lozinkom prestaju da vaze.
    private static string GetPasswordStamp(User user) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(user.PasswordHash)))[..16];

    private static Task SetStatus(HttpResponse response, int status)
    {
        response.StatusCode = status;
        return Task.CompletedTask;
    }

    // Deaktiviran nalog, promenjena uloga ili lozinka vaze odmah, ne tek kad kolacic istekne.
    private static async Task ValidateUserAsync(CookieValidatePrincipalContext context)
    {
        var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
        var id = context.Principal!.GetUserId();
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);

        if (user is { IsActive: true }
            && context.Principal!.IsInRole(user.Role.ToString())
            && context.Principal!.HasClaim(PasswordStampClaim, GetPasswordStamp(user))) return;

        context.RejectPrincipal();
        await context.HttpContext.SignOutAsync();
    }
}
