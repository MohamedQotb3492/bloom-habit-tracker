namespace bloom.api.Data.Entities;

public class Goal
{
    public int Id  { get; set; } 
    public int UserId { get; set; }
    public AppUser User { get; set; } = null!;
    public string Title { get; set; } = string.Empty; 
    public string? Description { get; set; }
    public Visibility Visibility { get; set; } = Visibility.View;
    public Priority Priority { get; set; } = Priority.Medium;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Habit> Habits { get; set; } = new List<Habit>();

}