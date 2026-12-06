using bloom.api.Common;
using bloom.api.Data;
using bloom.api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Features.Friends;

public class PermissionService(AppDbContext db) : IPermissionService
{
    public Task<bool> AreFriendsAsync(int userId1, int userId2, CancellationToken ct = default)
    {
        if (userId1 == userId2)
            return Task.FromResult(false);

        return db.Friendships.AnyAsync(
            f => f.Status == FriendshipStatus.Accepted &&
                 ((f.RequesterId == userId1 && f.ReceiverId == userId2) ||
                  (f.RequesterId == userId2 && f.ReceiverId == userId1)),
            ct);
    }

    public async Task<bool> CanViewGoalAsync(int userId, int goalId, CancellationToken ct = default)
    {
        var goal = await db.Goals
            .AsNoTracking()
            .Where(g => g.Id == goalId)
            .Select(g => new { g.UserId, g.Visibility })
            .FirstOrDefaultAsync(ct);

        if (goal is null)
            return false;

        return await CanViewAsync(userId, goal.UserId, goal.Visibility, ct);
    }

    public async Task<bool> CanEditGoalAsync(int userId, int goalId, CancellationToken ct = default)
    {
        var goal = await db.Goals
            .AsNoTracking()
            .Where(g => g.Id == goalId)
            .Select(g => new { g.UserId, g.Visibility })
            .FirstOrDefaultAsync(ct);

        if (goal is null)
            return false;

        return await CanEditAsync(userId, goal.UserId, goal.Visibility, ct);
    }

    public async Task<bool> CanViewHabitAsync(int userId, int habitId, CancellationToken ct = default)
    {
        var habitGoal = await db.Habits
            .AsNoTracking()
            .Where(h => h.Id == habitId)
            .Select(h => new { h.Goal.UserId, h.Goal.Visibility })
            .FirstOrDefaultAsync(ct);

        if (habitGoal is null)
            return false;

        return await CanViewAsync(userId, habitGoal.UserId, habitGoal.Visibility, ct);
    }

    public async Task<bool> CanEditHabitAsync(int userId, int habitId, CancellationToken ct = default)
    {
        var habitGoal = await db.Habits
            .AsNoTracking()
            .Where(h => h.Id == habitId)
            .Select(h => new { h.Goal.UserId, h.Goal.Visibility })
            .FirstOrDefaultAsync(ct);

        if (habitGoal is null)
            return false;

        return await CanEditAsync(userId, habitGoal.UserId, habitGoal.Visibility, ct);
    }

    private Task<bool> CanViewAsync(int userId, int ownerId, Visibility visibility, CancellationToken ct)
    {
        if (ownerId == userId)
            return Task.FromResult(true);

        if (visibility == Visibility.Private)
            return Task.FromResult(false);

        // Visibility is View or Shared -> visible only to accepted friends.
        return AreFriendsAsync(userId, ownerId, ct);
    }

    private Task<bool> CanEditAsync(int userId, int ownerId, Visibility visibility, CancellationToken ct)
    {
        if (ownerId == userId)
            return Task.FromResult(true);

        if (visibility != Visibility.Shared)
            return Task.FromResult(false);

        // Only Shared goals (and their habits) are editable by accepted friends.
        return AreFriendsAsync(userId, ownerId, ct);
    }
}
