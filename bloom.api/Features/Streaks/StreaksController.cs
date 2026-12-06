using bloom.api.Features.Streaks.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace bloom.api.Features.Streaks;

[ApiController]
[Authorize]
[Route("api")]
public class StreaksController(IStreakService streakService) : ControllerBase
{
    [HttpGet("habits/{habitId:int}/streak")]
    [ProducesResponseType(typeof(HabitStreakDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetHabitStreak(int habitId, CancellationToken ct)
    {
        var result = await streakService.GetHabitStreakAsync(habitId, ct);
        return ToActionResult(result);
    }

    [HttpGet("streaks/summary")]
    [ProducesResponseType(typeof(UserStreaksSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUserSummary(CancellationToken ct)
    {
        var result = await streakService.GetUserSummaryAsync(ct);
        return ToActionResult(result);
    }

    [HttpGet("badges")]
    [ProducesResponseType(typeof(List<BadgeCatalogItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetBadges(CancellationToken ct)
    {
        var result = await streakService.GetBadgeCatalogAsync(ct);
        return ToActionResult(result);
    }

    [HttpGet("badges/me")]
    [ProducesResponseType(typeof(List<UserBadgeDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMyBadges([FromQuery] int? habitId, CancellationToken ct)
    {
        var result = await streakService.GetMyBadgesAsync(habitId, ct);
        return ToActionResult(result);
    }

    private IActionResult ToActionResult<T>(StreakResult<T> result)
    {
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return StatusCode(result.StatusCode, result.Data);
    }
}
