namespace bloom.api.Features.Streaks;

public readonly record struct StreakCalculation(
    int CurrentStreak,
    int LongestStreak,
    DateOnly? LastCheckInDate);

public static class StreakCalculator
{
    /// <summary>
    /// Computes active current streak, longest consecutive streak, and last check-in date
    /// from all qualifying check-in dates for a habit. Handles backfilled check-ins (e.g. yesterday)
    /// that bridge gaps between existing dates.
    /// </summary>
    public static StreakCalculation Calculate(IEnumerable<DateOnly> checkInDates, DateOnly today)
    {
        var dates = checkInDates
            .Distinct()
            .OrderBy(d => d)
            .ToList();

        if (dates.Count == 0)
            return new StreakCalculation(0, 0, null);

        var longest = 1;
        var trailingRun = 1;

        for (var i = 1; i < dates.Count; i++)
        {
            if (dates[i] == dates[i - 1].AddDays(1))
            {
                trailingRun++;
                if (trailingRun > longest)
                    longest = trailingRun;
            }
            else
            {
                trailingRun = 1;
            }
        }

        var lastDate = dates[^1];
        var isActive = lastDate >= today.AddDays(-1);
        var currentStreak = isActive ? trailingRun : 0;

        return new StreakCalculation(currentStreak, longest, lastDate);
    }

    /// <summary>
    /// Returns the effective current streak for read operations, resetting to 0 if the user
    /// missed both yesterday and today.
    /// </summary>
    public static int GetEffectiveCurrentStreak(int storedCurrentStreak, DateOnly? lastCheckInDate, DateOnly today)
    {
        if (storedCurrentStreak <= 0 || lastCheckInDate is null)
            return 0;

        return lastCheckInDate.Value >= today.AddDays(-1) ? storedCurrentStreak : 0;
    }
}
