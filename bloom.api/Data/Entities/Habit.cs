namespace bloom.api.Data.Entities;

public class Habit
{
    public int Id { get; set; } 
    public Goal Goal { get; set; } = null!;
    public int GoalId  { get; set; } 
    public Category? Category { get; set; } 
    public int? CategoryId { get; set; } 
    public string Title { get; set; } = string.Empty; 
    public string? Description { get; set; }
    public Priority Priority { get; set; } = Priority.Medium; 
    public HabitType Type { get; set; }= HabitType.Completed; 
    public DateOnly StartDate { get; set; }
    public string? Unit { get; set; }
    public int? TargetCount { get; set; }
    public bool IsActive { get; set; } = true; 
    
    public int CurrentStreak { get; set; } 
    public int LongestStreak { get; set; }
    public DateOnly? LastCheckInDate { get; set;}
    public ICollection<HabitLog> Logs { get; set; } = new List<HabitLog>();
    public ICollection<UserBadge> UserBadges { get; set; } = new List<UserBadge>();
}