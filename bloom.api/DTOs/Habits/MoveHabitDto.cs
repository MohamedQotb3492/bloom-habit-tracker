using System.ComponentModel.DataAnnotations;

namespace bloom.api.DTOs.Habits;

public class MoveHabitDto
{
    [Required]
    [Range(1, int.MaxValue)]
    public int? GoalId { get; set; }
}
