using bloom.api.Common;
using bloom.api.Data;
using bloom.api.Data.Entities;
using bloom.api.Features.Streaks;
using bloom.api.Features.Users.Dtos;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Features.Users;

public record UserResult<T>(T? Data, int StatusCode, string? Error = null);

public interface IUserService
{
    Task<UserResult<UserProfileDto>> GetMeAsync(CancellationToken ct = default);
    Task<UserResult<UserProfileDto>> UpdateMeAsync(UpdateUserProfileDto request, CancellationToken ct = default);
    Task<UserResult<bool>> DeleteMeAsync(CancellationToken ct = default);
}

public class UserService(
    AppDbContext db,
    ICurrentUser currentUser,
    IStreakService streakService) : IUserService
{
    public async Task<UserResult<UserProfileDto>> GetMeAsync(CancellationToken ct = default)
    {
        var userId = currentUser.UserId;

        var user = await db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null)
            return new UserResult<UserProfileDto>(null, StatusCodes.Status404NotFound, "User not found.");

        return new UserResult<UserProfileDto>(ToDto(user), StatusCodes.Status200OK);
    }

    public async Task<UserResult<UserProfileDto>> UpdateMeAsync(
        UpdateUserProfileDto request,
        CancellationToken ct = default)
    {
        var userId = currentUser.UserId;

        var user = await db.Users
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null)
            return new UserResult<UserProfileDto>(null, StatusCodes.Status404NotFound, "User not found.");

        user.Name = request.Name.Trim();
        await db.SaveChangesAsync(ct);

        return new UserResult<UserProfileDto>(ToDto(user), StatusCodes.Status200OK);
    }

    public async Task<UserResult<bool>> DeleteMeAsync(CancellationToken ct = default)
    {
        var userId = currentUser.UserId;

        var user = await db.Users
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user is null)
            return new UserResult<bool>(false, StatusCodes.Status404NotFound, "User not found.");

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        // If this user checked in on any friend's shared goal habits, capture those habit IDs
        // so their streaks are recalculated after removing this user's check-in logs.
        var affectedExternalHabitIds = await db.HabitLogs
            .AsNoTracking()
            .Where(l => l.UserId == userId && l.Habit.Goal.UserId != userId)
            .Select(l => l.HabitId)
            .Distinct()
            .ToListAsync(ct);

        // Explicitly delete all DeleteBehavior.Restrict dependents before deleting the user:
        // 1. Friendships (both sent and received)
        await db.Friendships
            .Where(f => f.RequesterId == userId || f.ReceiverId == userId)
            .ExecuteDeleteAsync(ct);

        // 2. UserBadges earned by this user OR linked to habits owned by this user
        await db.UserBadges
            .Where(ub => ub.UserId == userId || ub.Habit.Goal.UserId == userId)
            .ExecuteDeleteAsync(ct);

        // 3. HabitLogs created by this user OR linked to habits owned by this user
        await db.HabitLogs
            .Where(l => l.UserId == userId || l.Habit.Goal.UserId == userId)
            .ExecuteDeleteAsync(ct);

        // Recalculate streaks on any friend-owned habits affected by removing this user's check-ins
        foreach (var externalHabitId in affectedExternalHabitIds)
        {
            await streakService.OnCheckInRemovedAsync(externalHabitId, ct);
        }

        // 4. Delete the user (cascades cleanly to owned Goals -> Habits)
        db.Users.Remove(user);
        await db.SaveChangesAsync(ct);

        await transaction.CommitAsync(ct);

        return new UserResult<bool>(true, StatusCodes.Status204NoContent);
    }

    private static UserProfileDto ToDto(AppUser user) => new(
        user.Id,
        user.Name,
        user.Username,
        user.Email,
        user.CreatedAt);
}
