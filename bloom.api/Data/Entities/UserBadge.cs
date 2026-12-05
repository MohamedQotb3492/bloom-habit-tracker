namespace bloom.api.Data.Entities;
public class UserBadge
{
    public int Id { get; set; }
 
    public int UserId { get; set; }
    public AppUser User { get; set; } = null!;
 
    public int BadgeId { get; set; }
    public Badge Badge { get; set; } = null!;
 
    public int HabitId { get; set; }       // habit whose streak earned it
    public Habit Habit { get; set; } = null!;
 
    public DateTime EarnedAt { get; set; } = DateTime.UtcNow;
}