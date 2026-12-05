using bloom.api.Data;
using bloom.api.Data.Entities;
using bloom.api.Features.Auth.Dtos;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Features.Auth;

public record AuthResult(AuthResponse? Data, int StatusCode, string? Error = null);

public interface IAuthService
{
    Task<AuthResult> RegisterAsync(RegisterRequestDto request, CancellationToken ct = default);
    Task<AuthResult> LoginAsync(LoginRequestDto request, CancellationToken ct = default);
}

public class AuthService(AppDbContext db, IJwtTokenService jwtTokenService) : IAuthService
{
    public async Task<AuthResult> RegisterAsync(RegisterRequestDto request, CancellationToken ct = default)
    {
        var normalizedUsername = request.Username.Trim().ToLowerInvariant();
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        if (await db.Users.AnyAsync(u => u.Username == normalizedUsername, ct))
            return new AuthResult(null, StatusCodes.Status409Conflict, "Username is already taken.");

        if (await db.Users.AnyAsync(u => u.Email == normalizedEmail, ct))
            return new AuthResult(null, StatusCodes.Status409Conflict, "Email is already registered.");

        var user = new AppUser
        {
            Name = request.Name.Trim(),
            Username = normalizedUsername,
            Email = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            CreatedAt = DateTime.UtcNow
        };

        db.Users.Add(user);
        await db.SaveChangesAsync(ct);

        var (token, expiresAt) = jwtTokenService.GenerateJwtToken(user);
        var response = new AuthResponse(
            token,
            expiresAt,
            new AuthUserDto(user.Id, user.Name, user.Username, user.Email));

        return new AuthResult(response, StatusCodes.Status201Created);
    }

    public async Task<AuthResult> LoginAsync(LoginRequestDto request, CancellationToken ct = default)
    {
        var identifier = request.UsernameOrEmail.Trim().ToLowerInvariant();

        var user = await db.Users.FirstOrDefaultAsync(
            u => u.Username == identifier || u.Email == identifier, ct);

        // Guard against non-BCrypt placeholder hashes (like the seeded devuser).
        var validPassword = user is not null
            && user.PasswordHash.StartsWith("$2")
            && BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);

        if (!validPassword || user is null)
            return new AuthResult(null, StatusCodes.Status401Unauthorized, "Invalid username/email or password.");

        var (token, expiresAt) = jwtTokenService.GenerateJwtToken(user);
        var response = new AuthResponse(
            token,
            expiresAt,
            new AuthUserDto(user.Id, user.Name, user.Username, user.Email));

        return new AuthResult(response, StatusCodes.Status200OK);
    }
}
