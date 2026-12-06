using bloom.api.Features.Users.Dtos;
using FluentValidation;

namespace bloom.api.Features.Users.Validators;

public class UpdateUserProfileValidator : AbstractValidator<UpdateUserProfileDto>
{
    public UpdateUserProfileValidator()
    {
        RuleFor(u => u.Name)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("Name is required.")
            .Must(name => !string.IsNullOrWhiteSpace(name))
            .WithMessage("Name cannot be whitespace.")
            .Must(name => name.Trim().Length <= 100)
            .WithMessage("Name must be at most 100 characters.");
    }
}
