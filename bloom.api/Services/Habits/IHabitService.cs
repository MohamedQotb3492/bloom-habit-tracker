using bloom.api.DTOs.Habits;

namespace bloom.api.Services.Habits;

public interface IHabitService
{
    Task<HabitServiceResult<HabitResponseDto>> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<HabitServiceResult<List<HabitResponseDto>>> GetByGoalAsync(int goalId, string? sortBy = null, CancellationToken cancellationToken = default);
    Task<HabitServiceResult<HabitResponseDto>> CreateAsync(CreateHabitDto dto, CancellationToken cancellationToken = default);
    Task<HabitServiceResult<HabitResponseDto>> UpdateAsync(int id, UpdateHabitDto dto, CancellationToken cancellationToken = default);
    Task<HabitServiceResult<HabitResponseDto>> MoveToGoalAsync(int id, int goalId, CancellationToken cancellationToken = default);
    Task<HabitServiceResult> RemoveFromGoalAsync(int goalId, int habitId, CancellationToken cancellationToken = default);
    Task<HabitServiceResult> DeleteAsync(int id, CancellationToken cancellationToken = default);
}
