using bloom.api.Features.Auth.Dtos;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace bloom.api.Features.Auth;

[ApiController]
[Route("api/auth")]
public class AuthController(
    IAuthService authService,
    IValidator<RegisterRequestDto> registerValidator,
    IValidator<LoginRequestDto> loginValidator) : ControllerBase
{
    /// <summary>
    /// Register a new user account and return a JWT access token.
    /// </summary>
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequestDto request, CancellationToken ct)
    {
        var validation = await registerValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
            return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var result = await authService.RegisterAsync(request, ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return StatusCode(result.StatusCode, result.Data);
    }

    /// <summary>
    /// Sign in with a username or email and password to receive a JWT access token.
    /// </summary>
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequestDto request, CancellationToken ct)
    {
        var validation = await loginValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
            return ValidationProblem(new ValidationProblemDetails(validation.ToDictionary()));

        var result = await authService.LoginAsync(request, ct);
        if (result.Error is not null)
            return Problem(detail: result.Error, statusCode: result.StatusCode);

        return Ok(result.Data);
    }
}
