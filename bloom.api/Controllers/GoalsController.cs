using bloom.api.Common;
using bloom.api.Data;
using bloom.api.Data.Entities;
using bloom.api.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class GoalsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ICurrentUser _currentUser;
    private readonly IPermissionService _permissions;

    public GoalsController(AppDbContext context, ICurrentUser currentUser, IPermissionService permissions)
    {
        _context = context;
        _currentUser = currentUser;
        _permissions = permissions;
    }

    private static GoalResponseDto ToResponse(Goal g) => new()
    {
        Id = g.Id,
        Title = g.Title,
        Description = g.Description,
        CreatedAt = g.CreatedAt,
        Priority = g.Priority,
        Visibility = g.Visibility
    };

    /// <summary>
    /// Create a new goal for the current user.
    /// </summary>
    [HttpPost]
    public async Task<ActionResult<GoalResponseDto>> Create(CreateGoalDto dto)
    {
        var goal = new Goal
        {
            UserId = _currentUser.UserId,
            Title = dto.Title,
            Description = dto.Description,
            Priority = dto.Priority,
            Visibility = dto.Visibility
        };

        _context.Goals.Add(goal);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = goal.Id }, ToResponse(goal));
    }

    /// <summary>
    /// List the current user's goals, sorted by date or priority.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<List<GoalResponseDto>>> GetAll([FromQuery] string sortBy = "date")
    {
        var userId = _currentUser.UserId;

        var query = _context.Goals
            .AsNoTracking()
            .Where(g => g.UserId == userId);

        // Priority is stored as text in the database, so we spell out the order.
        query = string.Equals(sortBy, "priority", StringComparison.OrdinalIgnoreCase)
            ? query.OrderBy(g => g.Priority == Priority.High ? 0 : g.Priority == Priority.Medium ? 1 : 2)
                   .ThenByDescending(g => g.CreatedAt)
            : query.OrderByDescending(g => g.CreatedAt);

        var goals = await query.ToListAsync();
        return Ok(goals.Select(ToResponse).ToList());
    }

    /// <summary>
    /// Get a goal by ID if owned by the current user or visible via a friend.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<GoalResponseDto>> GetById(int id, CancellationToken ct)
    {
        var userId = _currentUser.UserId;

        if (!await _permissions.CanViewGoalAsync(userId, id, ct))
            return NotFound();

        var goal = await _context.Goals
            .AsNoTracking()
            .FirstOrDefaultAsync(g => g.Id == id, ct);

        return goal == null ? NotFound() : Ok(ToResponse(goal));
    }

    /// <summary>
    /// Update a goal (owner or accepted friends on a shared goal; only the owner can change visibility).
    /// </summary>
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, CreateGoalDto dto, CancellationToken ct)
    {
        var userId = _currentUser.UserId;

        var goal = await _context.Goals
            .FirstOrDefaultAsync(g => g.Id == id, ct);

        if (goal == null)
            return NotFound();

        if (!await _permissions.CanEditGoalAsync(userId, id, ct))
        {
            // Hide private and non-friend goals as 404; return 403 when a friend can view but not edit.
            var canView = await _permissions.CanViewGoalAsync(userId, id, ct);
            return canView
                ? Problem(detail: "Only the owner or friends on a shared goal can edit this goal.", statusCode: StatusCodes.Status403Forbidden)
                : NotFound();
        }

        goal.Title = dto.Title;
        goal.Description = dto.Description;
        goal.Priority = dto.Priority;

        // Only the goal owner can change visibility (also guards against CreateGoalDto's default Visibility.View).
        if (goal.UserId == userId)
            goal.Visibility = dto.Visibility;

        await _context.SaveChangesAsync(ct);
        return NoContent();
    }

    /// <summary>
    /// Delete a goal and its associated habits and badges (owner only).
    /// </summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var userId = _currentUser.UserId;

        var goal = await _context.Goals
            .FirstOrDefaultAsync(g => g.Id == id, ct);

        if (goal == null)
            return NotFound();

        if (goal.UserId != userId)
        {
            // Hide private and non-friend goals as 404; return 403 when a friend tries to delete a visible goal.
            var canView = await _permissions.CanViewGoalAsync(userId, id, ct);
            return canView
                ? Problem(detail: "Only the goal owner can delete this goal.", statusCode: StatusCodes.Status403Forbidden)
                : NotFound();
        }

        // Remove UserBadges linked to habits in this goal first (UserBadge.Habit uses DeleteBehavior.Restrict).
        await using var transaction = await _context.Database.BeginTransactionAsync(ct);

        await _context.UserBadges
            .Where(ub => ub.Habit.GoalId == goal.Id)
            .ExecuteDeleteAsync(ct);

        _context.Goals.Remove(goal);
        await _context.SaveChangesAsync(ct);

        await transaction.CommitAsync(ct);
        return NoContent();
    }
}