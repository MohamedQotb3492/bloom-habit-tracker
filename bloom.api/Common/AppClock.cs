namespace bloom.api.Common;

/// <summary>
/// App-wide "what day is it?" clock. Check-in days, streaks and "today"/"yesterday" are based on the
/// configured time zone (App:TimeZone, default Africa/Cairo) instead of raw UTC, so a day rolls over
/// at local midnight rather than at 02:00 in Egypt.
/// </summary>
public static class AppClock
{
    public const string DefaultTimeZoneId = "Africa/Cairo";

    private static TimeZoneInfo _zone = Resolve(DefaultTimeZoneId);

    public static void Configure(string? timeZoneId)
    {
        _zone = Resolve(string.IsNullOrWhiteSpace(timeZoneId) ? DefaultTimeZoneId : timeZoneId);
    }

    public static DateOnly Today()
        => DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, _zone));

    private static TimeZoneInfo Resolve(string id)
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById(id);
        }
        catch (Exception ex) when (ex is TimeZoneNotFoundException or InvalidTimeZoneException)
        {
            // Missing tzdata on the host: fall back to UTC rather than crashing at startup.
            return TimeZoneInfo.Utc;
        }
    }
}
