using bloom.api.Common;
using bloom.api.Data;
using bloom.api.Data.Entities;
using bloom.api.Features.CheckIns.Dtos;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Features.CheckIns;

public record CheckInResult<T>(T? Data, int StatusCode, string? Error = null);

public interface ICheckInService
{
    Task<CheckInResult<CheckInResponseDto>> CheckInTodayAsync(int habitId, CheckInRequestDto request, CancellationToken ct = default);
    Task<CheckInResult<CheckInResponseDto>> CheckInYesterdayAsync(int habitId, CheckInRequestDto request, CancellationToken ct = default);
    Task<CheckInResult<HabitStatsDto>> GetStatsAsync(int habitId, CancellationToken ct = default);
}

public class CheckInService(AppDbContext db, ICurrentUser currentUser, IPermissionService permissions) : ICheckInService
{
    private record HabitInfo(int Id, HabitType Type, DateOnly StartDate, bool IsActive, string? Unit);

    public Task<CheckInResult<CheckInResponseDto>> CheckInTodayAsync(
        int habitId, CheckInRequestDto request, CancellationToken ct = default)
        => CheckInAsync(habitId, Today(), request, ct);

    public Task<CheckInResult<CheckInResponseDto>> CheckInYesterdayAsync(
        int habitId, CheckInRequestDto request, CancellationToken ct = default)
        => CheckInAsync(habitId, Today().AddDays(-1), request, ct);

    private static DateOnly Today() => DateOnly.FromDateTime(DateTime.UtcNow);

    private async Task<CheckInResult<CheckInResponseDto>> CheckInAsync(
        int habitId, DateOnly date, CheckInRequestDto request, CancellationToken ct)
    {
        var userId = currentUser.UserId;

        var habit = await FindHabitAsync(habitId, ct);
        // Logging a check-in is an edit: owner, or a friend when the goal is Shared.
        if (habit is null || !await permissions.CanEditHabitAsync(userId, habitId, ct))
            return Fail<CheckInResponseDto>(StatusCodes.Status404NotFound, "Habit not found.");

        if (!habit.IsActive)
            return Fail<CheckInResponseDto>(StatusCodes.Status400BadRequest, "This habit is not active.");

        if (date < habit.StartDate)
            return Fail<CheckInResponseDto>(StatusCodes.Status400BadRequest,
                $"This habit starts on {habit.StartDate:yyyy-MM-dd}, so you can't check in on {date:yyyy-MM-dd}.");

        if (habit.Type == HabitType.Amount)
        {
            if (request.Amount is null || request.Amount <= 0)
                return Fail<CheckInResponseDto>(StatusCodes.Status400BadRequest,
                    "An amount greater than 0 is required for this habit.");
        }
        else if (request.Amount is not null)
        {
            return Fail<CheckInResponseDto>(StatusCodes.Status400BadRequest,
                "This habit is checked in as completed, so an amount is not allowed.");
        }

        var alreadyCheckedIn = await db.HabitLogs
            .AnyAsync(l => l.HabitId == habitId && l.LogDate == date, ct);

        if (alreadyCheckedIn)
            return Fail<CheckInResponseDto>(StatusCodes.Status409Conflict,
                $"Already checked in on {date:yyyy-MM-dd}.");

        var log = new HabitLog
        {
            HabitId = habit.Id,
            UserId = userId,
            LogDate = date,
            Completed = habit.Type == HabitType.Completed,
            Amount = habit.Type == HabitType.Amount ? request.Amount : null,
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim()
        };

        db.HabitLogs.Add(log);
        await db.SaveChangesAsync(ct);

        // TODO(Dev 5): call the streak logic here after the check-in is saved

        var response = new CheckInResponseDto
        {
            Id = log.Id,
            HabitId = log.HabitId,
            LogDate = log.LogDate,
            Completed = log.Completed,
            Amount = log.Amount,
            Note = log.Note,
            CheckedInByUserId = log.UserId
        };

        return new CheckInResult<CheckInResponseDto>(response, StatusCodes.Status201Created);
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
            TotalCheckIns = await logs.CountAsync(ct)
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
            .Select(h => new HabitInfo(h.Id, h.Type, h.StartDate, h.IsActive, h.Unit))
            .FirstOrDefaultAsync(ct);
    }

    private static CheckInResult<T> Fail<T>(int statusCode, string error)
        => new(default, statusCode, error);
}