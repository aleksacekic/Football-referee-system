namespace FootballRef.Api.Models;

public class MatchOfficial
{
    public int MatchId { get; set; }
    public Match Match { get; set; } = null!;
    public OfficialRole Role { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public int? Kilometers { get; set; } // ukupno, tamo i nazad
    public decimal? RatePerKm { get; set; } // cena u trenutku upisa, vidi Mileage
    public Assessment? Assessment { get; set; } // ocena delegata; null dok je ne zapocne
}
