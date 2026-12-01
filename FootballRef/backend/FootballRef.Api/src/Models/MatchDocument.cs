namespace FootballRef.Api.Models;

// Sam fajl je na disku; u bazi je samo putanja.
public class MatchDocument
{
    public int Id { get; set; }
    public int MatchId { get; set; }
    public Match Match { get; set; } = null!;
    public DocumentType Type { get; set; }
    public required string FileName { get; set; }
    public required string StoragePath { get; set; }
    public int UploadedById { get; set; }
    public User UploadedBy { get; set; } = null!;
    public DateTime UploadedAt { get; set; }
}
