using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using bloom.api.Data.Entities;

namespace bloom.api.DTOs;

public class CreateGoalDto
{
    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Description { get; set; }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public Priority Priority { get; set; } = Priority.Medium;

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public Visibility Visibility { get; set; } = Visibility.View;
}

public class GoalResponseDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime CreatedAt { get; set; }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public Priority Priority { get; set; }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public Visibility Visibility { get; set; }
}