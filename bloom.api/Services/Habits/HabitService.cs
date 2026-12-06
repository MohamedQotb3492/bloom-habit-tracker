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
    private readonly IPermissionService _permissions;

    public HabitService(AppDbContext context, ICurrentUser currentUser, IPermissionService permissions)
    {
        _context = context;
        _currentUser = currentUser;
        _permissions = permissions;
    }

    public async Task<HabitServiceResult<HabitResponseDto>> GetByIdAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // Owner, or a friend when the goal is View or Shared. Hidden habits return 404.
        if (!await _permissions.CanViewHabitAsync(userId, id, cancellationToken))
            return HabitServiceResult<HabitResponseDto>.NotFound($"Habit with id {id} was not found.");

        var habit = await _context.Habits
            .AsNoTracking()
            .FirstOrDefaultAsync(h => h.Id == id, cancellationToken);

        if (habit is null)
            return HabitServiceResult<HabitResponseDto>.NotFound($"Habit with id {id} was not found.");

        return HabitServiceResult<HabitResponseDto>.Success(HabitResponseDto.FromEntity(habit));
    }

    public async Task<HabitServiceResult<List<HabitResponseDto>>> GetByGoalAsync(
        int goalId,
        string? sortBy = null,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // Owner, or a friend when the goal is View or Shared. Hidden goals return 404.
        if (!await _permissions.CanViewGoalAsync(userId, goalId, cancellationToken))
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
        var response = habits.Select(HabitResponseDto.FromEntity).ToList();

        return HabitServiceResult<List<HabitResponseDto>>.Success(response);
    }

    public async Task<HabitServiceResult<HabitResponseDto>> CreateAsync(
        CreateHabitDto dto,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;
        var goalId = dto.GoalId!.Value;

        // Owner, or a friend when the goal is Shared.
        if (!await _permissions.CanEditGoalAsync(userId, goalId, cancellationToken))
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

        // Owner, or a friend when the habit's goal is Shared.
        if (!await _permissions.CanEditHabitAsync(userId, id, cancellationToken))
            return HabitServiceResult<HabitResponseDto>.NotFound($"Habit with id {id} was not found.");

        var habit = await _context.Habits
            .FirstOrDefaultAsync(h => h.Id == id, cancellationToken);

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

        return HabitServiceResult<HabitResponseDto>.Success(HabitResponseDto.FromEntity(habit));
    }

    public async Task<HabitServiceResult<HabitResponseDto>> MoveToGoalAsync(
        int id,
        int goalId,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // Must be able to edit the current goal...
        if (!await _permissions.CanEditHabitAsync(userId, id, cancellationToken))
            return HabitServiceResult<HabitResponseDto>.NotFound($"Habit with id {id} was not found.");

        var habit = await _context.Habits
            .Include(h => h.Goal)
            .FirstOrDefaultAsync(h => h.Id == id, cancellationToken);

        if (habit is null)
            return HabitServiceResult<HabitResponseDto>.NotFound($"Habit with id {id} was not found.");

        if (habit.GoalId == goalId)
            return HabitServiceResult<HabitResponseDto>.BadRequest($"Habit {id} is already in goal {goalId}.");

        // ...and the target goal.
        if (!await _permissions.CanEditGoalAsync(userId, goalId, cancellationToken))
            return HabitServiceResult<HabitResponseDto>.NotFound($"Goal with id {goalId} was not found.");

        // Stop a friend from moving the owner's habit into a goal owned by someone else (e.g. their own).
        var targetOwnerId = await _context.Goals
            .AsNoTracking()
            .Where(g => g.Id == goalId)
            .Select(g => g.UserId)
            .FirstAsync(cancellationToken);

        if (targetOwnerId != habit.Goal.UserId)
            return HabitServiceResult<HabitResponseDto>.BadRequest("Habits can only be moved between goals that have the same owner.");

        habit.GoalId = goalId;
        await _context.SaveChangesAsync(cancellationToken);

        return HabitServiceResult<HabitResponseDto>.Success(HabitResponseDto.FromEntity(habit));
    }

    public async Task<HabitServiceResult> RemoveFromGoalAsync(
        int goalId,
        int habitId,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;

        // Owner, or a friend when the goal is Shared.
        if (!await _permissions.CanEditGoalAsync(userId, goalId, cancellationToken))
            return HabitServiceResult.NotFound($"Habit with id {habitId} was not found in goal {goalId}.");

        var habit = await _context.Habits
            .FirstOrDefaultAsync(
                h => h.Id == habitId && h.GoalId == goalId,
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

        // Owner, or a friend when the habit's goal is Shared.
        if (!await _permissions.CanEditHabitAsync(userId, id, cancellationToken))
            return HabitServiceResult.NotFound($"Habit with id {id} was not found.");

        var habit = await _context.Habits
            .FirstOrDefaultAsync(h => h.Id == id, cancellationToken);

        if (habit is null)
            return HabitServiceResult.NotFound($"Habit with id {id} was not found.");

        await DeleteHabitWithBadgesAsync(habit, cancellationToken);
        return HabitServiceResult.Success();
    }

    private Task<bool> CategoryExistsAsync(int categoryId, CancellationToken cancellationToken) =>
        _context.Categories
            .AsNoTracking()
            .AnyAsync(c => c.Id == categoryId, cancellationToken);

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
