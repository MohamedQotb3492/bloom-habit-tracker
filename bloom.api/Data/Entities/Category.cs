namespace bloom.api.Data.Entities;

public class Category
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
 
    public ICollection<Habit> Habits { get; set; } = new List<Habit>();
}