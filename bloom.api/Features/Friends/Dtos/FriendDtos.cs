using System.Text.Json.Serialization;
using bloom.api.Data.Entities;

namespace bloom.api.Features.Friends.Dtos;

public record SendFriendRequestDto(string Username);

public record FriendUserDto(
    int Id,
    string Name,
    string Username
);

public record FriendDto(
    int FriendshipId,
    FriendUserDto Friend,
    DateTime Since
);

public record FriendRequestDto(
    int Id,
    FriendUserDto Requester,
    FriendUserDto Receiver,
    [property: JsonConverter(typeof(JsonStringEnumConverter))] FriendshipStatus Status,
    DateTime CreatedAt
);

public record PendingRequestsResponseDto(
    List<FriendRequestDto> Incoming,
    List<FriendRequestDto> Outgoing
);
