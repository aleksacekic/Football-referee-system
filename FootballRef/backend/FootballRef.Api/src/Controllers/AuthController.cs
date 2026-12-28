using System.ComponentModel.DataAnnotations;
using FootballRef.Api.Auth;
using FootballRef.Api.Data;
using FootballRef.Api.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace FootballRef.Api.Controllers;

public record LoginRequest(
    [Required, MaxLength(200)] string Email,
    [Required, MaxLength(200)] string Password);

public record CurrentUserResponse(int Id, string Email, string FirstName, string LastName, UserRole Role)
{
    public static CurrentUserResponse From(User user) =>
        new(user.Id, user.Email, user.FirstName, user.LastName, user.Role);
}

[ApiController]
[Route("api/auth")]
public class AuthController(AppDbContext db, IPasswordHasher<User> hasher) : ControllerBase
{
    // Za nepostojeci nalog se ipak racuna hes, da se po vremenu odgovora
    // ne bi videlo koji email postoji.
    private static readonly string DummyHash =
        new PasswordHasher<User>().HashPassword(null!, Guid.NewGuid().ToString());

    [AllowAnonymous]
    [EnableRateLimiting(AuthSetup.PasswordRateLimit)]
    [HttpPost("login")]
    public async Task<ActionResult<CurrentUserResponse>> Login(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);

        var result = hasher.VerifyHashedPassword(user!, user?.PasswordHash ?? DummyHash, request.Password);
        if (user is not { IsActive: true } || result == PasswordVerificationResult.Failed) return Unauthorized();

        if (result == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = hasher.HashPassword(user, request.Password);
            await db.SaveChangesAsync();
        }

        await HttpContext.SignInAsync(AuthSetup.CreatePrincipal(user));
        return CurrentUserResponse.From(user);
    }

    [AllowAnonymous]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync();
        return NoContent();
    }

    [HttpGet("me")]
    public async Task<ActionResult<CurrentUserResponse>> Me()
    {
        var id = User.GetUserId();
        return CurrentUserResponse.From(await db.Users.AsNoTracking().FirstAsync(u => u.Id == id));
    }
}
