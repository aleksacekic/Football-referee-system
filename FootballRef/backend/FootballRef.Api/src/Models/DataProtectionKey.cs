namespace FootballRef.Api.Models;

// Kljuc kojim server sifruje kolacic prijave (vidi DbKeyRepository).
public class DataProtectionKey
{
    public int Id { get; set; }
    public required string Xml { get; set; }
}
