namespace bloom.api.Data.Entities;

public class AppUser
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty; 
    public string Email { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty; 
    public string PasswordHash { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow; 
    
    
    public ICollection<Goal> Goals { get; set; } = new List<Goal>();
    public ICollection<Friendship> SentRequests { get; set; } = new List<Friendship>();
    public ICollection<Friendship> ReceivedRequests { get; set; } = new List<Friendship>();
    public ICollection<HabitLog> HabitLogs { get; set; } = new List<HabitLog>();
    public ICollection<UserBadge> UserBadges { get; set; } = new List<UserBadge>();
}