using bloom.api.Features.CheckIns.Dtos;
using Microsoft.AspNetCore.Mvc;

namespace bloom.api.Features.CheckIns;

[ApiController]
[Route("api/habits/{habitId:int}/check-ins")]
public class CheckInsController(ICheckInService checkInService) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> CheckInToday(
        int habitId, [FromBody] CheckInRequestDto request, CancellationToken ct)
    {
        var result = await checkInService.CheckInTodayAsync(habitId, request, ct);
        return ToActionResult(result);
    }

    [HttpPost("yesterday")]
    public async Task<IActionResult> CheckInYesterday(
        int habitId, [FromBody] CheckInRequestDto request, CancellationToken ct)
    {
        var result = await checkInService.CheckInYesterdayAsync(habitId, request, ct);
        return ToActionResult(result);
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats(int habitId, CancellationToken ct)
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