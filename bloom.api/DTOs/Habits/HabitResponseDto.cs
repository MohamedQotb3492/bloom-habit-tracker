using System.Text.Json.Serialization;
using bloom.api.Data.Entities;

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

    public static HabitResponseDto FromEntity(Habit habit) => new()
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
        CurrentStreak = habit.CurrentStreak,
        LongestStreak = habit.LongestStreak,
        LastCheckInDate = habit.LastCheckInDate,
        GoalId = habit.GoalId,
        CategoryId = habit.CategoryId
    };
}
