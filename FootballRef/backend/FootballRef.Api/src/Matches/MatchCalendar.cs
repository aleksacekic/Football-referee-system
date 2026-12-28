using System.Text;
using FootballRef.Api.Models;

namespace FootballRef.Api.Matches;

// Mec kao .ics fajl (RFC 5545), koji otvaraju Google, Apple i Outlook kalendar.
public static class MatchCalendar
{
    public const string ContentType = "text/calendar; charset=utf-8";

    // Dva poluvremena, pauza i nadoknada; tacan kraj se ne zna unapred.
    private static readonly TimeSpan Duration = TimeSpan.FromHours(2);

    private const int MaxLineBytes = 75;

    public static byte[] Create(Match match)
    {
        string[] lines =
        [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//FootballRef//Matches//EN",
            "BEGIN:VEVENT",
            // Isti UID svaki put, da ponovo preuzet fajl zameni stari unos, a ne napravi drugi.
            $"UID:match-{match.Id}@footballref",
            $"DTSTAMP:{ToUtcText(DateTime.UtcNow)}",
            $"DTSTART:{ToUtcText(match.KickoffAt)}",
            $"DTEND:{ToUtcText(match.KickoffAt + Duration)}",
            $"SUMMARY:{Escape($"{match.HomeTeam.Name} - {match.AwayTeam.Name}")}",
            $"LOCATION:{Escape($"{match.Venue.Name}, {match.Venue.City}")}",
            $"DESCRIPTION:{Escape($"{match.Competition.League.Name} {match.Competition.Season.Name}, round {match.Round}")}",
            "END:VEVENT",
            "END:VCALENDAR",
        ];
        return Encoding.UTF8.GetBytes(string.Concat(lines.Select(line => Fold(line) + "\r\n")));
    }

    private static string ToUtcText(DateTime utc) => utc.ToString("yyyyMMdd'T'HHmmss'Z'");

    private static string Escape(string text) => text
        .Replace("\\", "\\\\").Replace(";", "\\;").Replace(",", "\\,").Replace("\r", "").Replace("\n", "\\n");

    // Red sme da ima najvise 75 bajtova; nastavak pocinje razmakom. Slovo se ne sece na pola.
    private static string Fold(string line)
    {
        var folded = new StringBuilder();
        var length = 0;
        foreach (var rune in line.EnumerateRunes())
        {
            if (length + rune.Utf8SequenceLength > MaxLineBytes)
            {
                folded.Append("\r\n ");
                length = 1;
            }
            folded.Append(rune);
            length += rune.Utf8SequenceLength;
        }
        return folded.ToString();
    }
}
