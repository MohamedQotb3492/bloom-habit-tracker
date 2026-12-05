namespace bloom.api.Features.Auth.Dtos;

public record RegisterRequestDto(
    string Name,
    string Username,
    string Email,
    string Password
    );

public record LoginRequestDto(
    string UsernameOrEmail,
    string Password
);

public record AuthUserDto(
    int Id,
    string Name,
    string Username,
    string Email
);

public record AuthResponse(
    string Token,
    DateTime ExpiresAt,
    AuthUserDto User 
); 

