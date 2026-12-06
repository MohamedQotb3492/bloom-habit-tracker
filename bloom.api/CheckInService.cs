using bloom.api.Common;
using bloom.api.Data;
using bloom.api.Data.Entities;
using bloom.api.Features.CheckIns.Dtos;
using bloom.api.Features.Streaks;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Features.CheckIns;

public record CheckInResult<T>(T? Data, int StatusCode, string? Error = null);

public interface ICheckInService
{
    Task<CheckInResult<List<CheckInResponseDto>>> GetRecentAsync(int habitId, int days = 35, CancellationToken ct = default);
    Task<CheckInResult<CheckInResponseDto>> CheckInTodayAsync(int habitId, CheckInRequestDto request, CancellationToken ct = default);
    Task<CheckInResult<CheckInResponseDto>> CheckInYesterdayAsync(int habitId, CheckInRequestDto request, CancellationToken ct = default);
    Task<CheckInResult<CheckInResponseDto>> UpsertTodayAsync(int habitId, CheckInRequestDto request, CancellationToken ct = default);
    Task<CheckInResult<CheckInResponseDto>> UpsertYesterdayAsync(int habitId, CheckInRequestDto request, CancellationToken ct = default);
    Task<CheckInResult<UndoCheckInResponseDto>> UndoTodayAsync(int habitId, CancellationToken ct = default);
    Task<CheckInResult<UndoCheckInResponseDto>> UndoYesterdayAsync(int habitId, CancellationToken ct = default);
    Task<CheckInResult<HabitStatsDto>> GetStatsAsync(int habitId, CancellationToken ct = default);
}

public class CheckInService(
    AppDbContext db,
    ICurrentUser currentUser,
    IPermissionService permissions,
    IStreakService streakService) : ICheckInService
{
    private record HabitInfo(
        int Id,
        HabitType Type,
        DateOnly StartDate,
        bool IsActive,
        string? Unit,
        int? TargetCount,
        int CurrentStreak,
        int LongestStreak,
        DateOnly? LastCheckInDate);

    private static DateOnly Today() => DateOnly.FromDateTime(DateTime.UtcNow);

    public async Task<CheckInResult<List<CheckInResponseDto>>> GetRecentAsync(
        int habitId,
        int days = 35,
        CancellationToken ct = default)
    {
        var habit = await FindHabitAsync(habitId, ct);
        if (habit is null || !await permissions.CanViewHabitAsync(currentUser.UserId, habitId, ct))
            return Fail<List<CheckInResponseDto>>(StatusCodes.Status404NotFound, "Habit not found.");

        var clampedDays = Math.Clamp(days, 1, 365);
        var today = Today();
        var minDate = today.AddDays(-(clampedDays - 1));
        var effectiveStreak = StreakCalculator.GetEffectiveCurrentStreak(
            habit.CurrentStreak,
            habit.LastCheckInDate,
            today);

        var logs = await db.HabitLogs
            .AsNoTracking()
            .Where(l => l.HabitId == habitId && l.LogDate >= minDate)
            .OrderByDescending(l => l.LogDate)
            .Select(l => new CheckInResponseDto
            {
                Id = l.Id,
                HabitId = l.HabitId,
                LogDate = l.LogDate,
                Completed = l.Completed,
                Amount = l.Amount,
                Note = l.Note,
                CheckedInByUserId = l.UserId,
                CurrentStreak = effectiveStreak,
                LongestStreak = habit.LongestStreak
            })
            .ToListAsync(ct);

        return new CheckInResult<List<CheckInResponseDto>>(logs, StatusCodes.Status200OK);
    }

    public Task<CheckInResult<CheckInResponseDto>> CheckInTodayAsync(
        int habitId, CheckInRequestDto request, CancellationToken ct = default)
        => SaveCheckInAsync(habitId, Today(), request, allowOverwrite: false, ct);

    public Task<CheckInResult<CheckInResponseDto>> CheckInYesterdayAsync(
        int habitId, CheckInRequestDto request, CancellationToken ct = default)
        => SaveCheckInAsync(habitId, Today().AddDays(-1), request, allowOverwrite: false, ct);

    public Task<CheckInResult<CheckInResponseDto>> UpsertTodayAsync(
        int habitId, CheckInRequestDto request, CancellationToken ct = default)
        => SaveCheckInAsync(habitId, Today(), request, allowOverwrite: true, ct);

    public Task<CheckInResult<CheckInResponseDto>> UpsertYesterdayAsync(
        int habitId, CheckInRequestDto request, CancellationToken ct = default)
        => SaveCheckInAsync(habitId, Today().AddDays(-1), request, allowOverwrite: true, ct);

    public Task<CheckInResult<UndoCheckInResponseDto>> UndoTodayAsync(
        int habitId, CancellationToken ct = default)
        => UndoCheckInAsync(habitId, Today(), ct);

    public Task<CheckInResult<UndoCheckInResponseDto>> UndoYesterdayAsync(
        int habitId, CancellationToken ct = default)
        => UndoCheckInAsync(habitId, Today().AddDays(-1), ct);

    private async Task<CheckInResult<CheckInResponseDto>> SaveCheckInAsync(
        int habitId,
        DateOnly date,
        CheckInRequestDto request,
        bool allowOverwrite,
        CancellationToken ct)
    {
        var userId = currentUser.UserId;

        var habit = await FindHabitAsync(habitId, ct);
        // Logging a check-in is an edit: owner, or a friend when the goal is Shared.
        if (habit is null || !await permissions.CanEditHabitAsync(userId, habitId, ct))
            return Fail<CheckInResponseDto>(StatusCodes.Status404NotFound, "Habit not found.");

        if (!habit.IsActive)
            return Fail<CheckInResponseDto>(StatusCodes.Status400BadRequest, "This habit is not active.");

        // Only block when the habit is explicitly scheduled in the future (allowing a 1-day window
        // so habits created today can log yesterday, and local timezones ahead of UTC aren't blocked).
        if (habit.StartDate > Today().AddDays(1))
            return Fail<CheckInResponseDto>(StatusCodes.Status400BadRequest,
                $"This habit is scheduled to start on {habit.StartDate:yyyy-MM-dd}.");

        decimal? resolvedAmount = null;
        if (habit.Type == HabitType.Amount)
        {
            resolvedAmount = request.Amount ?? (habit.TargetCount is > 0 ? (decimal?)habit.TargetCount.Value : null);
            if (resolvedAmount is null || resolvedAmount <= 0)
                return Fail<CheckInResponseDto>(StatusCodes.Status400BadRequest,
                    "An amount greater than 0 is required for this habit (or set a daily target on the habit).");
        }
        else if (request.Amount is not null)
        {
            return Fail<CheckInResponseDto>(StatusCodes.Status400BadRequest,
                "This habit is checked in as completed, so an amount is not allowed.");
        }

        var existingLog = await db.HabitLogs
            .FirstOrDefaultAsync(l => l.HabitId == habitId && l.LogDate == date, ct);

        if (existingLog is not null && !allowOverwrite)
            return Fail<CheckInResponseDto>(StatusCodes.Status409Conflict,
                $"Already checked in on {date:yyyy-MM-dd}.");

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        HabitLog log;
        int statusCode;
        var normalizedNote = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();

        if (existingLog is not null)
        {
            existingLog.UserId = userId;
            existingLog.Completed = habit.Type == HabitType.Completed;
            existingLog.Amount = habit.Type == HabitType.Amount ? resolvedAmount : null;
            if (request.Note is not null)
                existingLog.Note = normalizedNote;

            log = existingLog;
            statusCode = StatusCodes.Status200OK;
        }
        else
        {
            log = new HabitLog
            {
                HabitId = habit.Id,
                UserId = userId,
                LogDate = date,
                Completed = habit.Type == HabitType.Completed,
                Amount = habit.Type == HabitType.Amount ? resolvedAmount : null,
                Note = normalizedNote
            };
            db.HabitLogs.Add(log);
            statusCode = StatusCodes.Status201Created;
        }

        await db.SaveChangesAsync(ct);

        var streakUpdate = await streakService.OnCheckInAddedAsync(habit.Id, date, ct);

        await transaction.CommitAsync(ct);

        var response = new CheckInResponseDto
        {
            Id = log.Id,
            HabitId = log.HabitId,
            LogDate = log.LogDate,
            Completed = log.Completed,
            Amount = log.Amount,
            Note = log.Note,
            CheckedInByUserId = log.UserId,
            CurrentStreak = streakUpdate.CurrentStreak,
            LongestStreak = streakUpdate.LongestStreak,
            NewlyEarnedBadges = streakUpdate.NewlyEarnedBadges
        };

        return new CheckInResult<CheckInResponseDto>(response, statusCode);
    }

    private async Task<CheckInResult<UndoCheckInResponseDto>> UndoCheckInAsync(
        int habitId,
        DateOnly date,
        CancellationToken ct)
    {
        var userId = currentUser.UserId;

        var habit = await FindHabitAsync(habitId, ct);
        // Undoing a check-in is an edit: owner, or a friend when the goal is Shared.
        if (habit is null || !await permissions.CanEditHabitAsync(userId, habitId, ct))
            return Fail<UndoCheckInResponseDto>(StatusCodes.Status404NotFound, "Habit not found.");

        var existingLog = await db.HabitLogs
            .FirstOrDefaultAsync(l => l.HabitId == habitId && l.LogDate == date, ct);

        if (existingLog is null)
            return Fail<UndoCheckInResponseDto>(StatusCodes.Status404NotFound,
                $"No check-in found on {date:yyyy-MM-dd}.");

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        db.HabitLogs.Remove(existingLog);
        await db.SaveChangesAsync(ct);

        var streakUpdate = await streakService.OnCheckInRemovedAsync(habit.Id, ct);

        await transaction.CommitAsync(ct);

        var response = new UndoCheckInResponseDto
        {
            HabitId = habit.Id,
            RemovedDate = date,
            CurrentStreak = streakUpdate.CurrentStreak,
            LongestStreak = streakUpdate.LongestStreak,
            LastCheckInDate = streakUpdate.LastCheckInDate
        };

        return new CheckInResult<UndoCheckInResponseDto>(response, StatusCodes.Status200OK);
    }

    public async Task<CheckInResult<HabitStatsDto>> GetStatsAsync(int habitId, CancellationToken ct = default)
    {
        var habit = await FindHabitAsync(habitId, ct);
        // Viewing stats is a read: owner, or a friend when the goal is View or Shared.
        if (habit is null || !await permissions.CanViewHabitAsync(currentUser.UserId, habitId, ct))
            return Fail<HabitStatsDto>(StatusCodes.Status404NotFound, "Habit not found.");

        var logs = db.HabitLogs.AsNoTracking().Where(l => l.HabitId == habitId);

        var stats = new HabitStatsDto
        {
            HabitId = habit.Id,
            Type = habit.Type,
            Unit = habit.Unit,
            TotalCheckIns = await logs.CountAsync(ct),
            CurrentStreak = StreakCalculator.GetEffectiveCurrentStreak(
                habit.CurrentStreak,
                habit.LastCheckInDate,
                Today()),
            LongestStreak = habit.LongestStreak,
            LastCheckInDate = habit.LastCheckInDate
        };

        if (habit.Type == HabitType.Completed)
        {
            stats.DaysCompleted = await logs.CountAsync(l => l.Completed, ct);
        }
        else
        {
            var average = await logs.AverageAsync(l => l.Amount, ct);
            stats.AverageDailyAmount = average is null ? null : Math.Round(average.Value, 2);
            stats.TotalAmount = await logs.SumAsync(l => l.Amount ?? 0, ct);
        }

        return new CheckInResult<HabitStatsDto>(stats, StatusCodes.Status200OK);
    }

    // Access is checked by IPermissionService at each call site (view for stats, edit for check-ins).
    private Task<HabitInfo?> FindHabitAsync(int habitId, CancellationToken ct)
    {
        return db.Habits
            .AsNoTracking()
            .Where(h => h.Id == habitId)
            .Select(h => new HabitInfo(
                h.Id,
                h.Type,
                h.StartDate,
                h.IsActive,
                h.Unit,
                h.TargetCount,
                h.CurrentStreak,
                h.LongestStreak,
                h.LastCheckInDate))
            .FirstOrDefaultAsync(ct);
    }

    private static CheckInResult<T> Fail<T>(int statusCode, string error)
        => new(default, statusCode, error);
}
