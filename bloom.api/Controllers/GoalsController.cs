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

    public GoalsController(AppDbContext context, ICurrentUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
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

    [HttpGet("{id}")]
    public async Task<ActionResult<GoalResponseDto>> GetById(int id)
    {
        var userId = _currentUser.UserId;

        var goal = await _context.Goals
            .AsNoTracking()
            .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);

        return goal == null ? NotFound() : Ok(ToResponse(goal));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, CreateGoalDto dto)
    {
        var userId = _currentUser.UserId;

        var goal = await _context.Goals
            .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);

        if (goal == null)
            return NotFound();

        goal.Title = dto.Title;
        goal.Description = dto.Description;
        goal.Priority = dto.Priority;
        goal.Visibility = dto.Visibility;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var userId = _currentUser.UserId;

        var goal = await _context.Goals
            .FirstOrDefaultAsync(g => g.Id == id && g.UserId == userId);

        if (goal == null)
            return NotFound();

        // Remove UserBadges linked to habits in this goal first (UserBadge.Habit uses DeleteBehavior.Restrict).
        await using var transaction = await _context.Database.BeginTransactionAsync();

        await _context.UserBadges
            .Where(ub => ub.Habit.GoalId == goal.Id)
            .ExecuteDeleteAsync();

        _context.Goals.Remove(goal);
        await _context.SaveChangesAsync();

        await transaction.CommitAsync();
        return NoContent();
    }
}