using bloom.api.Features.Users.Dtos;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace bloom.api.Features.Users;

[ApiController]
[Authorize]
[Route("api/users")]
public class UsersController(
    IUserService userService,
    IValidator<UpdateUserProfileDto> updateValidator) : ControllerBase
{
    /// <summary>
    /// Get the currently authenticated user's profile.
    /// </summary>
    [HttpGet("me")]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMe(CancellationToken ct)
    {
        var result = await userService.GetMeAsync(ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return Ok(result.Data);
    }

    /// <summary>
    /// Update the current user's display name.
    /// </summary>
    [HttpPut("me")]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateMe([FromBody] UpdateUserProfileDto request, CancellationToken ct)
    {
        var validation = await updateValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
            return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var result = await userService.UpdateMeAsync(request, ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return Ok(result.Data);
    }

    /// <summary>
    /// Permanently delete the current user's account and all associated data.
    /// </summary>
    [HttpDelete("me")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteMe(CancellationToken ct)
    {
        var result = await userService.DeleteMeAsync(ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return NoContent();
    }
}
