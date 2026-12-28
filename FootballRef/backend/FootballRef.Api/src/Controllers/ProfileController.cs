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

public record UnavailabilityResponse(int Id, DateOnly DateFrom, DateOnly DateTo, string? Reason);

public record ProfileResponse(
    string Email, string FirstName, string LastName, string? Phone, IReadOnlyList<UnavailabilityResponse> Unavailabilities);

// Email nije ovde: njime se korisnik prijavljuje, pa ga menja samo admin.
public record UpdateProfileRequest(
    [Required(ErrorMessage = "First name is required.")]
    [MaxLength(100, ErrorMessage = "First name is too long.")] string FirstName,
    [Required(ErrorMessage = "Last name is required.")]
    [MaxLength(100, ErrorMessage = "Last name is too long.")] string LastName,
    [RegularExpression(@"\s*\+?[0-9][0-9 /-]{5,18}\s*", ErrorMessage = "Enter a valid phone number.")] string? Phone);

public record ChangePasswordRequest(
    [Required(ErrorMessage = "Enter your current password.")]
    [MaxLength(200, ErrorMessage = "The password is too long.")] string CurrentPassword,
    [Required(ErrorMessage = "Enter a new password.")]
    [MinLength(10, ErrorMessage = "Use at least 10 characters.")]
    [MaxLength(200, ErrorMessage = "The password is too long.")] string NewPassword);

public record AddUnavailabilityRequest(
    [Required(ErrorMessage = "Enter the start date.")] DateOnly? DateFrom,
    [Required(ErrorMessage = "Enter the end date.")] DateOnly? DateTo,
    [MaxLength(200, ErrorMessage = "The reason is too long.")] string? Reason);

// Profil prijavljenog korisnika. Id se uvek uzima iz prijave, nikad iz zahteva.
[ApiController]
[Route("api/profile")]
public class ProfileController(AppDbContext db, IPasswordHasher<User> hasher) : ControllerBase
{
    [HttpGet]
    public async Task<ProfileResponse> Get()
    {
        var id = User.GetUserId();
        var today = LocalTime.Today;
        var user = await db.Users.AsNoTracking()
            .Include(u => u.Unavailabilities.Where(x => x.DateTo >= today).OrderBy(x => x.DateFrom))
            .FirstAsync(u => u.Id == id);

        return new ProfileResponse(user.Email, user.FirstName, user.LastName, user.Phone,
            user.Unavailabilities.Select(x => new UnavailabilityResponse(x.Id, x.DateFrom, x.DateTo, x.Reason)).ToList());
    }

    [HttpPut]
    public async Task<ProfileResponse> Update(UpdateProfileRequest request)
    {
        var user = await LoadUserAsync();
        user.FirstName = request.FirstName.Trim();
        user.LastName = request.LastName.Trim();
        user.Phone = TrimToNull(request.Phone);
        await db.SaveChangesAsync();
        return await Get();
    }

    [EnableRateLimiting(AuthSetup.PasswordRateLimit)]
    [HttpPost("password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var user = await LoadUserAsync();
        if (hasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword) == PasswordVerificationResult.Failed)
            return FieldError("currentPassword", "Wrong current password.");
        if (request.NewPassword == request.CurrentPassword)
            return FieldError("newPassword", "The new password must be different.");

        user.PasswordHash = hasher.HashPassword(user, request.NewPassword);
        await db.SaveChangesAsync();

        // Stari kolacici vise ne vaze (vidi AuthSetup), pa ovaj uredjaj dobija nov.
        await HttpContext.SignInAsync(AuthSetup.CreatePrincipal(user));
        return NoContent();
    }

    [Authorize(Roles = nameof(UserRole.Referee))]
    [HttpPost("unavailability")]
    public async Task<ActionResult<ProfileResponse>> AddUnavailability(AddUnavailabilityRequest request)
    {
        var (from, to, today) = (request.DateFrom!.Value, request.DateTo!.Value, LocalTime.Today);
        if (from < today) return FieldError("dateFrom", "The start date must not be in the past.");
        if (to < from) return FieldError("dateTo", "The end date must not be before the start date.");
        if (to > today.AddYears(1)) return FieldError("dateTo", "Enter dates within the next year.");

        var id = User.GetUserId();
        await using var transaction = await db.Database.BeginTransactionAsync();
        // Red sudije je zakljucan do kraja transakcije: neaktivnost i dodela meca ne mogu istovremeno.
        await db.Database.ExecuteSqlAsync($"SELECT 1 FROM users WHERE id = {id} FOR UPDATE");

        if (await db.RefereeUnavailability.AnyAsync(x => x.UserId == id && x.DateFrom <= to && x.DateTo >= from))
            return ConflictError("This overlaps a period you already added.");

        var (start, end) = (LocalTime.ToUtc(from), LocalTime.ToUtc(to.AddDays(1)));
        var match = await db.Matches.AsNoTracking()
            .Include(m => m.HomeTeam).Include(m => m.AwayTeam)
            .Where(m => m.Officials.Any(o => o.UserId == id) && m.KickoffAt >= start && m.KickoffAt < end)
            .OrderBy(m => m.KickoffAt)
            .FirstOrDefaultAsync();
        if (match is not null)
            return ConflictError($"You are assigned to {match.HomeTeam.Name} - {match.AwayTeam.Name} on {LocalTime.ToDate(match.KickoffAt):yyyy-MM-dd}.");

        db.RefereeUnavailability.Add(new RefereeUnavailability
        {
            UserId = id, DateFrom = from, DateTo = to, Reason = TrimToNull(request.Reason),
        });
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return await Get();
    }

    // Period koji je prosao ostaje kao istorija.
    [Authorize(Roles = nameof(UserRole.Referee))]
    [HttpDelete("unavailability/{id:int}")]
    public async Task<ActionResult<ProfileResponse>> RemoveUnavailability(int id)
    {
        var userId = User.GetUserId();
        var today = LocalTime.Today;
        var deleted = await db.RefereeUnavailability
            .Where(x => x.Id == id && x.UserId == userId && x.DateTo >= today)
            .ExecuteDeleteAsync();
        return deleted == 0 ? NotFound() : await Get();
    }

    private Task<User> LoadUserAsync()
    {
        var id = User.GetUserId();
        return db.Users.FirstAsync(u => u.Id == id);
    }

    private static string? TrimToNull(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    // Greska ispod jednog polja forme.
    private ActionResult FieldError(string field, string message)
    {
        ModelState.AddModelError(field, message);
        return ValidationProblem();
    }

    private ObjectResult ConflictError(string message) => Problem(statusCode: StatusCodes.Status409Conflict, detail: message);
}
