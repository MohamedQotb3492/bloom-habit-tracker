namespace bloom.api.Features.Users.Dtos;

public record UserProfileDto(
    int Id,
    string Name,
    string Username,
    string Email,
    DateTime CreatedAt
);

public record UpdateUserProfileDto(
    string Name
);
