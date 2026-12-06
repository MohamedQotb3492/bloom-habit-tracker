using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using bloom.api.Data.Entities;

namespace bloom.api.DTOs.Habits;

public class CreateHabitDto : HabitInputDto
{
    [EnumDataType(typeof(Priority))]
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public Priority? Priority { get; set; }

    public DateOnly? StartDate { get; set; }

    [Required]
    [Range(1, int.MaxValue)]
    public int? GoalId { get; set; }
}
