using bloom.api.Common;
using bloom.api.Data;
using bloom.api.Data.Entities;
using bloom.api.DTOs;
using bloom.api.Features.Friends.Dtos;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Features.Friends;

public record FriendResult<T>(T? Data, int StatusCode, string? Error = null);
public record FriendResult(int StatusCode, string? Error = null);

public interface IFriendService
{
    Task<FriendResult<FriendRequestDto>> SendRequestAsync(int currentUserId, SendFriendRequestDto request, CancellationToken ct = default);
    Task<FriendResult<FriendRequestDto>> AcceptRequestAsync(int currentUserId, int friendshipId, CancellationToken ct = default);
    Task<FriendResult<FriendRequestDto>> DeclineRequestAsync(int currentUserId, int friendshipId, CancellationToken ct = default);
    Task<List<FriendDto>> GetFriendsAsync(int currentUserId, CancellationToken ct = default);
    Task<PendingRequestsResponseDto> GetPendingRequestsAsync(int currentUserId, CancellationToken ct = default);
    Task<FriendResult> RemoveFriendshipAsync(int currentUserId, int friendshipId, CancellationToken ct = default);
    Task<FriendResult<List<GoalResponseDto>>> GetFriendGoalsAsync(int currentUserId, int friendId, string sortBy, CancellationToken ct = default);
}

public class FriendService(AppDbContext db, IPermissionService permissionService) : IFriendService
{
    public async Task<FriendResult<FriendRequestDto>> SendRequestAsync(
        int currentUserId,
        SendFriendRequestDto request,
        CancellationToken ct = default)
    {
        var normalizedUsername = request.Username.Trim().TrimStart('@').ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(normalizedUsername))
            return new FriendResult<FriendRequestDto>(null, StatusCodes.Status400BadRequest, "Username is required.");

        var targetUser = await db.Users
            .AsNoTracking()
            .Where(u => u.Username == normalizedUsername)
            .Select(u => new FriendUserDto(u.Id, u.Name, u.Username))
            .FirstOrDefaultAsync(ct);

        if (targetUser is null)
            return new FriendResult<FriendRequestDto>(null, StatusCodes.Status404NotFound, "User not found.");

        if (targetUser.Id == currentUserId)
            return new FriendResult<FriendRequestDto>(null, StatusCodes.Status400BadRequest, "You cannot send a friend request to yourself.");

        var currentUser = await db.Users
            .AsNoTracking()
            .Where(u => u.Id == currentUserId)
            .Select(u => new FriendUserDto(u.Id, u.Name, u.Username))
            .FirstOrDefaultAsync(ct);

        if (currentUser is null)
            return new FriendResult<FriendRequestDto>(null, StatusCodes.Status401Unauthorized, "Current user not found.");

        var existing = await db.Friendships.FirstOrDefaultAsync(
            f => (f.RequesterId == currentUserId && f.ReceiverId == targetUser.Id) ||
                 (f.RequesterId == targetUser.Id && f.ReceiverId == currentUserId),
            ct);

        if (existing is not null)
        {
            if (existing.Status == FriendshipStatus.Accepted)
                return new FriendResult<FriendRequestDto>(null, StatusCodes.Status409Conflict, "You are already friends with this user.");

            if (existing.Status == FriendshipStatus.Pending)
            {
                var message = existing.RequesterId == currentUserId
                    ? "Friend request already sent."
                    : "This user has already sent you a friend request. Accept it instead.";

                return new FriendResult<FriendRequestDto>(null, StatusCodes.Status409Conflict, message);
            }

            // Re-open a previously declined request cleanly instead of leaving duplicate rows.
            existing.RequesterId = currentUserId;
            existing.ReceiverId = targetUser.Id;
            existing.Status = FriendshipStatus.Pending;
            existing.CreatedAt = DateTime.UtcNow;

            await db.SaveChangesAsync(ct);

            var reopenedDto = new FriendRequestDto(existing.Id, currentUser, targetUser, existing.Status, existing.CreatedAt);
            return new FriendResult<FriendRequestDto>(reopenedDto, StatusCodes.Status201Created);
        }

        var friendship = new Friendship
        {
            RequesterId = currentUserId,
            ReceiverId = targetUser.Id,
            Status = FriendshipStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        db.Friendships.Add(friendship);
        await db.SaveChangesAsync(ct);

        var createdDto = new FriendRequestDto(friendship.Id, currentUser, targetUser, friendship.Status, friendship.CreatedAt);
        return new FriendResult<FriendRequestDto>(createdDto, StatusCodes.Status201Created);
    }

    public Task<FriendResult<FriendRequestDto>> AcceptRequestAsync(int currentUserId, int friendshipId, CancellationToken ct = default)
        => RespondToRequestAsync(currentUserId, friendshipId, FriendshipStatus.Accepted, ct);

    public Task<FriendResult<FriendRequestDto>> DeclineRequestAsync(int currentUserId, int friendshipId, CancellationToken ct = default)
        => RespondToRequestAsync(currentUserId, friendshipId, FriendshipStatus.Declined, ct);

    public async Task<List<FriendDto>> GetFriendsAsync(int currentUserId, CancellationToken ct = default)
    {
        var rows = await db.Friendships
            .AsNoTracking()
            .Where(f => f.Status == FriendshipStatus.Accepted &&
                        (f.RequesterId == currentUserId || f.ReceiverId == currentUserId))
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new
            {
                f.Id,
                f.RequesterId,
                RequesterName = f.Requester.Name,
                RequesterUsername = f.Requester.Username,
                f.ReceiverId,
                ReceiverName = f.Receiver.Name,
                ReceiverUsername = f.Receiver.Username,
                f.CreatedAt
            })
            .ToListAsync(ct);

        return rows.Select(r =>
        {
            var friend = r.RequesterId == currentUserId
                ? new FriendUserDto(r.ReceiverId, r.ReceiverName, r.ReceiverUsername)
                : new FriendUserDto(r.RequesterId, r.RequesterName, r.RequesterUsername);

            return new FriendDto(r.Id, friend, r.CreatedAt);
        }).ToList();
    }

    public async Task<PendingRequestsResponseDto> GetPendingRequestsAsync(int currentUserId, CancellationToken ct = default)
    {
        var rows = await db.Friendships
            .AsNoTracking()
            .Where(f => f.Status == FriendshipStatus.Pending &&
                        (f.RequesterId == currentUserId || f.ReceiverId == currentUserId))
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new
            {
                f.Id,
                f.RequesterId,
                RequesterName = f.Requester.Name,
                RequesterUsername = f.Requester.Username,
                f.ReceiverId,
                ReceiverName = f.Receiver.Name,
                ReceiverUsername = f.Receiver.Username,
                f.Status,
                f.CreatedAt
            })
            .ToListAsync(ct);

        var incoming = new List<FriendRequestDto>();
        var outgoing = new List<FriendRequestDto>();

        foreach (var r in rows)
        {
            var dto = new FriendRequestDto(
                r.Id,
                new FriendUserDto(r.RequesterId, r.RequesterName, r.RequesterUsername),
                new FriendUserDto(r.ReceiverId, r.ReceiverName, r.ReceiverUsername),
                r.Status,
                r.CreatedAt);

            if (r.ReceiverId == currentUserId)
                incoming.Add(dto);
            else
                outgoing.Add(dto);
        }

        return new PendingRequestsResponseDto(incoming, outgoing);
    }

    public async Task<FriendResult> RemoveFriendshipAsync(int currentUserId, int friendshipId, CancellationToken ct = default)
    {
        var friendship = await db.Friendships.FirstOrDefaultAsync(f => f.Id == friendshipId, ct);

        if (friendship is null)
            return new FriendResult(StatusCodes.Status404NotFound, "Friendship not found.");

        var isParticipant = friendship.RequesterId == currentUserId || friendship.ReceiverId == currentUserId;
        if (!isParticipant)
            return new FriendResult(StatusCodes.Status403Forbidden, "You do not have permission to modify this friendship.");

        if (friendship.Status == FriendshipStatus.Pending && friendship.RequesterId != currentUserId)
            return new FriendResult(StatusCodes.Status403Forbidden, "Only the sender can cancel a pending request. Use decline instead.");

        if (friendship.Status == FriendshipStatus.Declined)
            return new FriendResult(StatusCodes.Status409Conflict, "This friend request was already declined.");

        db.Friendships.Remove(friendship);
        await db.SaveChangesAsync(ct);

        return new FriendResult(StatusCodes.Status204NoContent);
    }

    public async Task<FriendResult<List<GoalResponseDto>>> GetFriendGoalsAsync(
        int currentUserId,
        int friendId,
        string sortBy,
        CancellationToken ct = default)
    {
        if (friendId == currentUserId)
            return new FriendResult<List<GoalResponseDto>>(null, StatusCodes.Status400BadRequest, "Use GET /api/goals to view your own goals.");

        var userExists = await db.Users.AnyAsync(u => u.Id == friendId, ct);
        if (!userExists)
            return new FriendResult<List<GoalResponseDto>>(null, StatusCodes.Status404NotFound, "User not found.");

        var areFriends = await permissionService.AreFriendsAsync(currentUserId, friendId, ct);
        if (!areFriends)
            return new FriendResult<List<GoalResponseDto>>(null, StatusCodes.Status403Forbidden, "You must be friends with this user to view their goals.");

        var query = db.Goals
            .AsNoTracking()
            .Where(g => g.UserId == friendId && g.Visibility != Visibility.Private);

        query = string.Equals(sortBy, "priority", StringComparison.OrdinalIgnoreCase)
            ? query.OrderBy(g => g.Priority == Priority.High ? 0 : g.Priority == Priority.Medium ? 1 : 2)
                   .ThenByDescending(g => g.CreatedAt)
            : query.OrderByDescending(g => g.CreatedAt);

        var goals = await query
            .Select(g => new GoalResponseDto
            {
                Id = g.Id,
                Title = g.Title,
                Description = g.Description,
                CreatedAt = g.CreatedAt,
                Priority = g.Priority,
                Visibility = g.Visibility
            })
            .ToListAsync(ct);

        return new FriendResult<List<GoalResponseDto>>(goals, StatusCodes.Status200OK);
    }

    private async Task<FriendResult<FriendRequestDto>> RespondToRequestAsync(
        int currentUserId,
        int friendshipId,
        FriendshipStatus newStatus,
        CancellationToken ct)
    {
        var friendship = await db.Friendships
            .Include(f => f.Requester)
            .Include(f => f.Receiver)
            .FirstOrDefaultAsync(f => f.Id == friendshipId, ct);

        if (friendship is null)
            return new FriendResult<FriendRequestDto>(null, StatusCodes.Status404NotFound, "Friend request not found.");

        if (friendship.ReceiverId != currentUserId)
            return new FriendResult<FriendRequestDto>(null, StatusCodes.Status403Forbidden, "Only the recipient can respond to this friend request.");

        if (friendship.Status != FriendshipStatus.Pending)
            return new FriendResult<FriendRequestDto>(
                null,
                StatusCodes.Status409Conflict,
                $"Friend request is already {friendship.Status.ToString().ToLowerInvariant()}.");

        friendship.Status = newStatus;
        await db.SaveChangesAsync(ct);

        var dto = new FriendRequestDto(
            friendship.Id,
            new FriendUserDto(friendship.Requester.Id, friendship.Requester.Name, friendship.Requester.Username),
            new FriendUserDto(friendship.Receiver.Id, friendship.Receiver.Name, friendship.Receiver.Username),
            friendship.Status,
            friendship.CreatedAt);

        return new FriendResult<FriendRequestDto>(dto, StatusCodes.Status200OK);
    }
}
