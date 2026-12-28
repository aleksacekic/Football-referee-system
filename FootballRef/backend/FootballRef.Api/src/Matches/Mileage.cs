using FootballRef.Api.Models;

namespace FootballRef.Api.Matches;

public record MileageResponse(int Kilometers, decimal RatePerKm, decimal Amount);

// Putni troskovi sluzbenog lica za jedan mec: ukupni kilometri, tamo i nazad.
public static class Mileage
{
    public const decimal RatePerKm = 25; // dinara
    public const int MaxKilometers = 2000;

    // null brise unos. Cena se pamti uz mec, pa njena kasnija promena ne menja stare iznose.
    public static void Set(MatchOfficial official, int? kilometers)
    {
        official.Kilometers = kilometers;
        official.RatePerKm = kilometers is null ? null : official.RatePerKm ?? RatePerKm;
    }

    public static MileageResponse? From(MatchOfficial official) =>
        official is { Kilometers: { } kilometers, RatePerKm: { } rate }
            ? new MileageResponse(kilometers, rate, kilometers * rate)
            : null;
}
