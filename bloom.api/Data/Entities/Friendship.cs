namespace bloom.api.Data.Entities;

public class Friendship
{
    public int Id { get; set; }
    public int RequesterId { get; set; }
    public AppUser Requester { get; set; } = null!; 
    public int ReceiverId { get; set; }
    public AppUser Receiver { get; set; } = null!; 
    public FriendshipStatus Status { get; set; } = FriendshipStatus.Pending; 
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}