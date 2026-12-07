using bloom.api.Features.CheckIns.Dtos;
using Microsoft.AspNetCore.Mvc;

namespace bloom.api.Features.CheckIns;

[ApiController]
[Route("api/habits/{habitId:int}/check-ins")]
public class CheckInsController(ICheckInService checkInService) : ControllerBase
{
    /// <summary>
    /// List recent check-in logs for a habit (defaults to the last 35 days).
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetRecent(
        int habitId,
        [FromQuery] int days = 35,
        CancellationToken ct = default)
    {
        var result = await checkInService.GetRecentAsync(habitId, days, ct);
        return ToActionResult(result);
    }

    /// <summary>
    /// Log a new check-in for today and update streaks and badges.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> CheckInToday(
        int habitId,
        [FromBody] CheckInRequestDto? request = null,
        CancellationToken ct = default)
    {
        var result = await checkInService.CheckInTodayAsync(habitId, request ?? new CheckInRequestDto(), ct);
        return ToActionResult(result);
    }

    /// <summary>
    /// Backfill a check-in for yesterday and recalculate streaks and badges.
    /// </summary>
    [HttpPost("yesterday")]
    public async Task<IActionResult> CheckInYesterday(
        int habitId,
        [FromBody] CheckInRequestDto? request = null,
        CancellationToken ct = default)
    {
        var result = await checkInService.CheckInYesterdayAsync(habitId, request ?? new CheckInRequestDto(), ct);
        return ToActionResult(result);
    }

    /// <summary>
    /// Create or update today's check-in amount and note.
    /// </summary>
    [HttpPut]
    public async Task<IActionResult> UpsertToday(
        int habitId,
        [FromBody] CheckInRequestDto? request = null,
        CancellationToken ct = default)
    {
        var result = await checkInService.UpsertTodayAsync(habitId, request ?? new CheckInRequestDto(), ct);
        return ToActionResult(result);
    }

    /// <summary>
    /// Create or update yesterday's check-in amount and note.
    /// </summary>
    [HttpPut("yesterday")]
    public async Task<IActionResult> UpsertYesterday(
        int habitId,
        [FromBody] CheckInRequestDto? request = null,
        CancellationToken ct = default)
    {
        var result = await checkInService.UpsertYesterdayAsync(habitId, request ?? new CheckInRequestDto(), ct);
        return ToActionResult(result);
    }

    /// <summary>
    /// Undo today's check-in and recalculate streaks.
    /// </summary>
    [HttpDelete]
    public async Task<IActionResult> UndoToday(int habitId, CancellationToken ct = default)
    {
        var result = await checkInService.UndoTodayAsync(habitId, ct);
        return ToActionResult(result);
    }

    /// <summary>
    /// Undo yesterday's check-in and recalculate streaks.
    /// </summary>
    [HttpDelete("yesterday")]
    public async Task<IActionResult> UndoYesterday(int habitId, CancellationToken ct = default)
    {
        var result = await checkInService.UndoYesterdayAsync(habitId, ct);
        return ToActionResult(result);
    }

    /// <summary>
    /// Get check-in statistics (totals, streaks, days completed, or daily average) for a habit.
    /// </summary>
    [HttpGet("stats")]
    public async Task<IActionResult> GetStats(int habitId, CancellationToken ct = default)
    {
        var result = await checkInService.GetStatsAsync(habitId, ct);
        return ToActionResult(result);
    }

    private IActionResult ToActionResult<T>(CheckInResult<T> result)
    {
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return StatusCode(result.StatusCode, result.Data);
    }
}
