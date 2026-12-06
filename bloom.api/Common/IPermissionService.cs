namespace bloom.api.Common;

/// <summary>
/// Centralizes friendship and goal/habit visibility checks across all modules.
/// Visibility on a Goal applies to all Habits belonging to that Goal:
/// - Owner: full view and edit access.
/// - Accepted Friend: can view View and Shared goals; can edit Shared goals only; Private goals are hidden.
/// - Non-friend (stranger, pending, declined): no access.
/// </summary>
public interface IPermissionService
{
    Task<bool> AreFriendsAsync(int userId1, int userId2, CancellationToken ct = default);
    Task<bool> CanViewGoalAsync(int userId, int goalId, CancellationToken ct = default);
    Task<bool> CanEditGoalAsync(int userId, int goalId, CancellationToken ct = default);
    Task<bool> CanViewHabitAsync(int userId, int habitId, CancellationToken ct = default);
    Task<bool> CanEditHabitAsync(int userId, int habitId, CancellationToken ct = default);
}
