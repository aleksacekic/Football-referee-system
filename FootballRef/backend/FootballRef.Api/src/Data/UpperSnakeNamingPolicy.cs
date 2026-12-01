using System.Text.Json;

namespace FootballRef.Api.Data;

// Enumi su u JSON-u isti kao u bazi: CLUB_REPRESENTATIVE, ASSISTANT_1...
public class UpperSnakeNamingPolicy : JsonNamingPolicy
{
    public override string ConvertName(string name) => EnumMapping.ToSnake(name).ToUpperInvariant();
}
