using System.Text.Json.Serialization;
using bloom.api.Data.Entities;
using bloom.api.Common;
using bloom.api.Features.Streaks;

namespace bloom.api.DTOs.Habits;

public class HabitResponseDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public Priority Priority { get; set; }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public HabitType Type { get; set; }

    public int? TargetCount { get; set; }
    public string? Unit { get; set; }
    public DateOnly StartDate { get; set; }
    public bool IsActive { get; set; }
    public int CurrentStreak { get; set; }
    public int LongestStreak { get; set; }
    public DateOnly? LastCheckInDate { get; set; }
    public int GoalId { get; set; }
    public int? CategoryId { get; set; }

    public bool CheckedInToday { get; set; }
    public decimal? TodayAmount { get; set; }
    public string? TodayNote { get; set; }
    public bool CheckedInYesterday { get; set; }
    public decimal? YesterdayAmount { get; set; }
    public string? YesterdayNote { get; set; }

    public static HabitResponseDto FromEntity(
        Habit habit,
        HabitLog? todayLog = null,
        HabitLog? yesterdayLog = null) => new()
    {
        Id = habit.Id,
        Title = habit.Title,
        Description = habit.Description,
        Priority = habit.Priority,
        Type = habit.Type,
        TargetCount = habit.TargetCount,
        Unit = habit.Unit,
        StartDate = habit.StartDate,
        IsActive = habit.IsActive,
        CurrentStreak = StreakCalculator.GetEffectiveCurrentStreak(
            habit.CurrentStreak,
            habit.LastCheckInDate,
            AppClock.Today()),
        LongestStreak = habit.LongestStreak,
        LastCheckInDate = habit.LastCheckInDate,
        GoalId = habit.GoalId,
        CategoryId = habit.CategoryId,
        CheckedInToday = todayLog is not null,
        TodayAmount = todayLog?.Amount,
        TodayNote = todayLog?.Note,
        CheckedInYesterday = yesterdayLog is not null,
        YesterdayAmount = yesterdayLog?.Amount,
        YesterdayNote = yesterdayLog?.Note
    };
}
