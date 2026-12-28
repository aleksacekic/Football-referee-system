namespace FootballRef.Api;

// U bazi je vreme u UTC, a dan (DateOnly) je uvek dan u Srbiji.
public static class LocalTime
{
    private static readonly TimeZoneInfo Belgrade = TimeZoneInfo.FindSystemTimeZoneById("Europe/Belgrade");

    public static DateOnly Today => ToDate(DateTime.UtcNow);

    public static DateTime ToLocal(DateTime utc) => TimeZoneInfo.ConvertTimeFromUtc(utc, Belgrade);

    public static DateOnly ToDate(DateTime utc) => DateOnly.FromDateTime(ToLocal(utc));

    public static DateTime ToUtc(DateOnly date, TimeOnly time = default) =>
        TimeZoneInfo.ConvertTimeToUtc(date.ToDateTime(time), Belgrade);
}
