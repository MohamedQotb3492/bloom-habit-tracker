using bloom.api.DTOs.Habits;
using bloom.api.Services.Habits;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace bloom.api.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public class HabitsController : ControllerBase
{
    private readonly IHabitService _habitService;

    public HabitsController(IHabitService habitService)
    {
        _habitService = habitService;
    }

    /// <summary>
    /// Get a habit by ID if the current user has permission to view it.
    /// </summary>
    [HttpGet("habits/{id}")]
    [ProducesResponseType(typeof(HabitResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int id, CancellationToken cancellationToken)
    {
        var result = await _habitService.GetByIdAsync(id, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>
    /// List habits belonging to a goal, optionally sorted by date or priority.
    /// </summary>
    [HttpGet("goals/{goalId}/habits")]
    [ProducesResponseType(typeof(List<HabitResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetByGoal(
        int goalId,
        [FromQuery] string? sortBy,
        CancellationToken cancellationToken)
    {
        var result = await _habitService.GetByGoalAsync(goalId, sortBy, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>
    /// Create a new habit under a goal (owner or friend on a shared goal).
    /// </summary>
    [HttpPost("habits")]
    [ProducesResponseType(typeof(HabitResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Create(
        [FromBody] CreateHabitDto dto,
        CancellationToken cancellationToken)
    {
        var result = await _habitService.CreateAsync(dto, cancellationToken);
        if (!result.IsSuccess)
            return ToProblem(result);

        return CreatedAtAction(nameof(GetById), new { id = result.Data!.Id }, result.Data);
    }

    /// <summary>
    /// Update a habit's details, target, priority, category, or active status.
    /// </summary>
    [HttpPut("habits/{id}")]
    [ProducesResponseType(typeof(HabitResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] UpdateHabitDto dto,
        CancellationToken cancellationToken)
    {
        var result = await _habitService.UpdateAsync(id, dto, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>
    /// Move a habit to a different goal.
    /// </summary>
    [HttpPatch("habits/{id}/goal")]
    [ProducesResponseType(typeof(HabitResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> MoveToGoal(
        int id,
        [FromBody] MoveHabitDto dto,
        CancellationToken cancellationToken)
    {
        var result = await _habitService.MoveToGoalAsync(id, dto.GoalId!.Value, cancellationToken);
        return ToActionResult(result);
    }

    /// <summary>
    /// Remove and delete a habit from a specific goal.
    /// </summary>
    [HttpDelete("goals/{goalId}/habits/{habitId}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemoveFromGoal(
        int goalId,
        int habitId,
        CancellationToken cancellationToken)
    {
        var result = await _habitService.RemoveFromGoalAsync(goalId, habitId, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblem(result);
    }

    /// <summary>
    /// Delete a habit along with its check-in logs and earned badges.
    /// </summary>
    [HttpDelete("habits/{id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var result = await _habitService.DeleteAsync(id, cancellationToken);
        return result.IsSuccess ? NoContent() : ToProblem(result);
    }

    private IActionResult ToActionResult<T>(HabitServiceResult<T> result) =>
        result.IsSuccess ? Ok(result.Data) : ToProblem(result);

    private IActionResult ToProblem(HabitServiceResult result)
    {
        var statusCode = result.Status switch
        {
            HabitResultStatus.NotFound => StatusCodes.Status404NotFound,
            HabitResultStatus.BadRequest => StatusCodes.Status400BadRequest,
            _ => StatusCodes.Status500InternalServerError
        };

        return Problem(detail: result.ErrorMessage, statusCode: statusCode);
    }
}
