using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using bloom.api.Data.Entities;
using bloom.api.Features.Streaks.Dtos;

namespace bloom.api.Features.CheckIns.Dtos;

public class CheckInRequestDto
{
    [Range(0.01, 1000000)]
    public decimal? Amount { get; set; }

    [MaxLength(500)]
    public string? Note { get; set; }
}

public class CheckInResponseDto
{
    public int Id { get; set; }
    public int HabitId { get; set; }
    public DateOnly LogDate { get; set; }
    public bool Completed { get; set; }
    public decimal? Amount { get; set; }
    public string? Note { get; set; }

    public int CheckedInByUserId { get; set; }

    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public List<UserBadgeDto> NewlyEarnedBadges { get; set; } = [];
}

public class UndoCheckInResponseDto
{
    public int HabitId { get; set; }
    public DateOnly RemovedDate { get; set; }
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public DateOnly? LastCheckInDate { get; set; }
}

public class HabitStatsDto
{
    public int HabitId { get; set; }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public HabitType Type { get; set; }

    public string? Unit { get; set; }

    public int TotalCheckIns { get; set; }

    public int? DaysCompleted { get; set; }

    public decimal? AverageDailyAmount { get; set; }

    public decimal? TotalAmount { get; set; }

    public int CurrentStreak { get; set; }

    public int LongestStreak { get; set; }

    public DateOnly? LastCheckInDate { get; set; }
}