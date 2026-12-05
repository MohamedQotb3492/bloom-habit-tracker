namespace bloom.api.Data.Entities; 
public class HabitLog
{
    public int Id { get; set; }
 
    public int HabitId { get; set; }       // unique index with LogDate
    public Habit Habit { get; set; } = null!;
 
    public int UserId { get; set; }        // who checked in (owner or friend on a shared goal)
    public AppUser User { get; set; } = null!;
 
    public DateOnly LogDate { get; set; }
    public bool Completed { get; set; }    // used by Completed habits
    public decimal? Amount { get; set; }   // used by Amount habits
    public string? Note { get; set; }
}
