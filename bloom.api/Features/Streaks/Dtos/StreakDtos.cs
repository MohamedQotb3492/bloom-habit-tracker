namespace bloom.api.Features.Streaks.Dtos;

public class BadgeDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int RequiredStreak { get; set; }
}

public class BadgeCatalogItemDto : BadgeDto
{
    public bool IsEarned { get; set; }
    public int EarnedCount { get; set; }
    public DateTime? FirstEarnedAt { get; set; }
}

public class UserBadgeDto
{
    public int Id { get; set; }
    public int BadgeId { get; set; }
    public string BadgeName { get; set; } = string.Empty;
    public string BadgeDescription { get; set; } = string.Empty;
    public int RequiredStreak { get; set; }
    public int HabitId { get; set; }
    public string HabitTitle { get; set; } = string.Empty;
    public DateTime EarnedAt { get; set; }
}

public class StreakUpdateResult
{
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public DateOnly? LastCheckInDate { get; set; }
    public List<UserBadgeDto> NewlyEarnedBadges { get; set; } = [];
}

public class HabitStreakDto
{
    public int HabitId { get; set; }
    public string HabitTitle { get; set; } = string.Empty;
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public DateOnly? LastCheckInDate { get; set; }
    public bool CheckedInToday { get; set; }
    public bool IsStreakActive { get; set; }
    public BadgeDto? NextMilestone { get; set; }
    public int? DaysToNextMilestone { get; set; }
    public List<UserBadgeDto> EarnedBadges { get; set; } = [];
}

public class HabitStreakItemDto
{
    public int HabitId { get; set; }
    public string HabitTitle { get; set; } = string.Empty;
    public int GoalId { get; set; }
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public DateOnly? LastCheckInDate { get; set; }
    public bool CheckedInToday { get; set; }
    public bool IsStreakActive { get; set; }
}

public class UserStreaksSummaryDto
{
    public int BestCurrentStreak { get; set; }
    public int BestLongestStreak { get; set; }
    public int ActiveStreakHabitsCount { get; set; }
    public int TotalBadgesEarned { get; set; }
    public BadgeDto? NextMilestone { get; set; }
    public int? DaysToNextMilestone { get; set; }
    public List<HabitStreakItemDto> Habits { get; set; } = [];
}
