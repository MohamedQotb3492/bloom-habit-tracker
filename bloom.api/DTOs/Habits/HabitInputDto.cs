using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using bloom.api.Data.Entities;

namespace bloom.api.DTOs.Habits;

public abstract class HabitInputDto : IValidatableObject
{
    [Required]
    [StringLength(200, MinimumLength = 1)]
    public string Title { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; set; }

    [Required]
    [EnumDataType(typeof(HabitType))]
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public HabitType? Type { get; set; }

    [Range(1, int.MaxValue)]
    public int? TargetCount { get; set; }

    [StringLength(50)]
    public string? Unit { get; set; }

    public int? CategoryId { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (Type == HabitType.Amount)
        {
            if (string.IsNullOrWhiteSpace(Unit))
            {
                yield return new ValidationResult(
                    "Unit is required when Type is Amount.",
                    [nameof(Unit)]);
            }
        }
        else if (Type == HabitType.Completed)
        {
            if (TargetCount.HasValue)
            {
                yield return new ValidationResult(
                    "TargetCount must be empty when Type is Completed.",
                    [nameof(TargetCount)]);
            }

            if (!string.IsNullOrWhiteSpace(Unit))
            {
                yield return new ValidationResult(
                    "Unit must be empty when Type is Completed.",
                    [nameof(Unit)]);
            }
        }
    }
}
