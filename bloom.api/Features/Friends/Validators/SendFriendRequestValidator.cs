using bloom.api.Features.Friends.Dtos;
using FluentValidation;

namespace bloom.api.Features.Friends.Validators;

public class SendFriendRequestValidator : AbstractValidator<SendFriendRequestDto>
{
    public SendFriendRequestValidator()
    {
        RuleFor(r => r.Username)
            .NotEmpty()
            .WithMessage("Username is required.")
            .MaximumLength(50)
            .WithMessage("Username cannot exceed 50 characters.");
    }
}
