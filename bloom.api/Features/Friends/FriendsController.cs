using bloom.api.Common;
using bloom.api.Features.Friends.Dtos;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;

namespace bloom.api.Features.Friends;

[ApiController]
[Route("api/friends")]
public class FriendsController(
    IFriendService friendService,
    ICurrentUser currentUser,
    IValidator<SendFriendRequestDto> sendRequestValidator) : ControllerBase
{
    [HttpPost("requests")]
    public async Task<IActionResult> SendRequest([FromBody] SendFriendRequestDto request, CancellationToken ct)
    {
        var validation = await sendRequestValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
            return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var result = await friendService.SendRequestAsync(currentUser.UserId, request, ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return StatusCode(result.StatusCode, result.Data);
    }

    [HttpPost("requests/{id:int}/accept")]
    public async Task<IActionResult> AcceptRequest(int id, CancellationToken ct)
    {
        var result = await friendService.AcceptRequestAsync(currentUser.UserId, id, ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return Ok(result.Data);
    }

    [HttpPost("requests/{id:int}/decline")]
    public async Task<IActionResult> DeclineRequest(int id, CancellationToken ct)
    {
        var result = await friendService.DeclineRequestAsync(currentUser.UserId, id, ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return Ok(result.Data);
    }

    [HttpGet]
    public async Task<IActionResult> GetFriends(CancellationToken ct)
    {
        var friends = await friendService.GetFriendsAsync(currentUser.UserId, ct);
        return Ok(friends);
    }

    [HttpGet("requests/pending")]
    public async Task<IActionResult> GetPendingRequests(CancellationToken ct)
    {
        var pending = await friendService.GetPendingRequestsAsync(currentUser.UserId, ct);
        return Ok(pending);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> RemoveFriendship(int id, CancellationToken ct)
    {
        var result = await friendService.RemoveFriendshipAsync(currentUser.UserId, id, ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return NoContent();
    }

    [HttpGet("{friendId:int}/goals")]
    public async Task<IActionResult> GetFriendGoals(int friendId, [FromQuery] string sortBy = "date", CancellationToken ct = default)
    {
        var result = await friendService.GetFriendGoalsAsync(currentUser.UserId, friendId, sortBy, ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return Ok(result.Data);
    }
}
