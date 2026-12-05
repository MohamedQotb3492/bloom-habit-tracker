namespace bloom.api.Data.Entities;

public class Badge
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int RequiredStreak { get; set; } // 3, 7, 30, 90, 180, 360, 720, 1000 (seeded)
 
    public ICollection<UserBadge> UserBadges { get; set; } = new List<UserBadge>();
}