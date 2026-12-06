using bloom.api.Common;
using bloom.api.Data;
using bloom.api.Data.Entities;
using bloom.api.DTOs.Habits;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Services.Habits;

public class HabitService : IHabitService
{
    private readonly AppDbContext _context;
    private readonly ICurrentUser _currentUser;

    public HabitService(AppDbContext context, ICurrentUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<HabitServiceResult<HabitResponseDto>> GetByIdAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // TODO (Dev 6 integration): check VIEW permission on the goal (for shared/view-only friend goals).
        var habit = await _context.Habits
            .AsNoTracking()
            .FirstOrDefaultAsync(h => h.Id == id && h.Goal.UserId == userId, cancellationToken);

        if (habit is null)
            return HabitServiceResult<HabitResponseDto>.NotFound($"Habit with id {id} was not found.");

        var dto = await MapSingleHabitAsync(habit, cancellationToken);
        return HabitServiceResult<HabitResponseDto>.Success(dto);
    }

    public async Task<HabitServiceResult<List<HabitResponseDto>>> GetByGoalAsync(
        int goalId,
        string? sortBy = null,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // TODO (Dev 6 integration): check VIEW permission on the goal (for shared/view-only friend goals).
        var goalExists = await GoalOwnedExistsAsync(goalId, userId, cancellationToken);
        if (!goalExists)
            return HabitServiceResult<List<HabitResponseDto>>.NotFound($"Goal with id {goalId} was not found.");

        var query = _context.Habits
            .AsNoTracking()
            .Where(h => h.GoalId == goalId);

        // Priority is stored as text ("Low", "Medium", "High"), so use a CASE-style order instead of alphabetical order.
        query = string.Equals(sortBy?.Trim(), "priority", StringComparison.OrdinalIgnoreCase)
            ? query.OrderBy(h => h.Priority == Priority.High ? 0 : h.Priority == Priority.Medium ? 1 : 2)
                   .ThenBy(h => h.Id)
            : query.OrderBy(h => h.StartDate)
                   .ThenBy(h => h.Id);

        var habits = await query.ToListAsync(cancellationToken);
        var response = await MapGoalHabitsAsync(goalId, habits, cancellationToken);

        return HabitServiceResult<List<HabitResponseDto>>.Success(response);
    }

    public async Task<HabitServiceResult<HabitResponseDto>> CreateAsync(
        CreateHabitDto dto,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;
        var goalId = dto.GoalId!.Value;

        // TODO (Dev 6 integration): check EDIT permission on the goal.
        var goalExists = await GoalOwnedExistsAsync(goalId, userId, cancellationToken);
        if (!goalExists)
            return HabitServiceResult<HabitResponseDto>.NotFound($"Goal with id {goalId} was not found.");

        if (dto.CategoryId.HasValue && !await CategoryExistsAsync(dto.CategoryId.Value, cancellationToken))
            return HabitServiceResult<HabitResponseDto>.NotFound($"Category with id {dto.CategoryId.Value} was not found.");

        var habit = new Habit
        {
            GoalId = goalId,
            Priority = dto.Priority ?? Priority.Medium,
            StartDate = dto.StartDate ?? DateOnly.FromDateTime(DateTime.UtcNow),
            IsActive = true,
            CurrentStreak = 0,
            LongestStreak = 0,
            LastCheckInDate = null
        };

        ApplyNormalizedInput(habit, dto);

        _context.Habits.Add(habit);
        await _context.SaveChangesAsync(cancellationToken);

        return HabitServiceResult<HabitResponseDto>.Success(HabitResponseDto.FromEntity(habit));
    }

    public async Task<HabitServiceResult<HabitResponseDto>> UpdateAsync(
        int id,
        UpdateHabitDto dto,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // TODO (Dev 6 integration): check EDIT permission on the goal.
        var habit = await _context.Habits
            .FirstOrDefaultAsync(h => h.Id == id && h.Goal.UserId == userId, cancellationToken);

        if (habit is null)
            return HabitServiceResult<HabitResponseDto>.NotFound($"Habit with id {id} was not found.");

        if (dto.CategoryId.HasValue && !await CategoryExistsAsync(dto.CategoryId.Value, cancellationToken))
            return HabitServiceResult<HabitResponseDto>.NotFound($"Category with id {dto.CategoryId.Value} was not found.");

        // Never modify GoalId, CurrentStreak, LongestStreak, or LastCheckInDate here.
        habit.Priority = dto.Priority!.Value;
        habit.StartDate = dto.StartDate!.Value;
        habit.IsActive = dto.IsActive!.Value;

        ApplyNormalizedInput(habit, dto);

        await _context.SaveChangesAsync(cancellationToken);

        var responseDto = await MapSingleHabitAsync(habit, cancellationToken);
        return HabitServiceResult<HabitResponseDto>.Success(responseDto);
    }

    public async Task<HabitServiceResult<HabitResponseDto>> MoveToGoalAsync(
        int id,
        int goalId,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // TODO (Dev 6 integration): check EDIT permission on the current goal.
        var habit = await _context.Habits
            .FirstOrDefaultAsync(h => h.Id == id && h.Goal.UserId == userId, cancellationToken);

        if (habit is null)
            return HabitServiceResult<HabitResponseDto>.NotFound($"Habit with id {id} was not found.");

        if (habit.GoalId == goalId)
            return HabitServiceResult<HabitResponseDto>.BadRequest($"Habit {id} is already in goal {goalId}.");

        // TODO (Dev 6 integration): check EDIT permission on the target goal.
        var targetGoalExists = await GoalOwnedExistsAsync(goalId, userId, cancellationToken);
        if (!targetGoalExists)
            return HabitServiceResult<HabitResponseDto>.NotFound($"Goal with id {goalId} was not found.");

        habit.GoalId = goalId;
        await _context.SaveChangesAsync(cancellationToken);

        var responseDto = await MapSingleHabitAsync(habit, cancellationToken);
        return HabitServiceResult<HabitResponseDto>.Success(responseDto);
    }

    public async Task<HabitServiceResult> RemoveFromGoalAsync(
        int goalId,
        int habitId,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // TODO (Dev 6 integration): check EDIT permission on the goal.
        var habit = await _context.Habits
            .FirstOrDefaultAsync(
                h => h.Id == habitId && h.GoalId == goalId && h.Goal.UserId == userId,
                cancellationToken);

        if (habit is null)
            return HabitServiceResult.NotFound($"Habit with id {habitId} was not found in goal {goalId}.");

        // Every habit must belong to a goal, so removing it from its goal deletes it.
        await DeleteHabitWithBadgesAsync(habit, cancellationToken);
        return HabitServiceResult.Success();
    }

    public async Task<HabitServiceResult> DeleteAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // TODO (Dev 6 integration): check EDIT permission on the goal.
        var habit = await _context.Habits
            .FirstOrDefaultAsync(h => h.Id == id && h.Goal.UserId == userId, cancellationToken);

        if (habit is null)
            return HabitServiceResult.NotFound($"Habit with id {id} was not found.");

        await DeleteHabitWithBadgesAsync(habit, cancellationToken);
        return HabitServiceResult.Success();
    }

    private Task<bool> GoalOwnedExistsAsync(int goalId, int userId, CancellationToken cancellationToken) =>
        _context.Goals
            .AsNoTracking()
            .AnyAsync(g => g.Id == goalId && g.UserId == userId, cancellationToken);

    private Task<bool> CategoryExistsAsync(int categoryId, CancellationToken cancellationToken) =>
        _context.Categories
            .AsNoTracking()
            .AnyAsync(c => c.Id == categoryId, cancellationToken);

    private async Task<HabitResponseDto> MapSingleHabitAsync(Habit habit, CancellationToken cancellationToken)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var yesterday = today.AddDays(-1);

        var recentLogs = await _context.HabitLogs
            .AsNoTracking()
            .Where(l => l.HabitId == habit.Id && (l.LogDate == today || l.LogDate == yesterday))
            .ToListAsync(cancellationToken);

        var todayLog = recentLogs.FirstOrDefault(l => l.LogDate == today);
        var yesterdayLog = recentLogs.FirstOrDefault(l => l.LogDate == yesterday);

        return HabitResponseDto.FromEntity(habit, todayLog, yesterdayLog);
    }

    private async Task<List<HabitResponseDto>> MapGoalHabitsAsync(
        int goalId,
        List<Habit> habits,
        CancellationToken cancellationToken)
    {
        if (habits.Count == 0)
            return [];

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var yesterday = today.AddDays(-1);

        var recentLogs = await _context.HabitLogs
            .AsNoTracking()
            .Where(l => l.Habit.GoalId == goalId && (l.LogDate == today || l.LogDate == yesterday))
            .ToListAsync(cancellationToken);

        var logsByKey = recentLogs.ToDictionary(l => (l.HabitId, l.LogDate));

        return habits.Select(h =>
        {
            logsByKey.TryGetValue((h.Id, today), out var todayLog);
            logsByKey.TryGetValue((h.Id, yesterday), out var yesterdayLog);
            return HabitResponseDto.FromEntity(h, todayLog, yesterdayLog);
        }).ToList();
    }

    private static void ApplyNormalizedInput(Habit habit, HabitInputDto dto)
    {
        var habitType = dto.Type!.Value;

        habit.Title = dto.Title.Trim();
        habit.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
        habit.Type = habitType;
        habit.CategoryId = dto.CategoryId;

        if (habitType == HabitType.Amount)
        {
            habit.TargetCount = dto.TargetCount;
            habit.Unit = string.IsNullOrWhiteSpace(dto.Unit) ? null : dto.Unit.Trim();
        }
        else
        {
            habit.TargetCount = null;
            habit.Unit = null;
        }
    }

    private async Task DeleteHabitWithBadgesAsync(Habit habit, CancellationToken cancellationToken)
    {
        // Delete dependent UserBadges first in the same transaction because UserBadge.Habit uses DeleteBehavior.Restrict.
        await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);

        await _context.UserBadges
            .Where(ub => ub.HabitId == habit.Id)
            .ExecuteDeleteAsync(cancellationToken);

        _context.Habits.Remove(habit);
        await _context.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);
    }
}
