using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using bloom.api.Data.Entities;

namespace bloom.api.DTOs.Habits;

public class UpdateHabitDto : HabitInputDto
{
    [Required]
    [EnumDataType(typeof(Priority))]
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public Priority? Priority { get; set; }

    [Required]
    public DateOnly? StartDate { get; set; }

    [Required]
    public bool? IsActive { get; set; }
}
