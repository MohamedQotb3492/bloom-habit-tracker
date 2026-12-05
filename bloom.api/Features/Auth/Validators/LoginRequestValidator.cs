namespace bloom.api.Features.Auth.Validators;
using FluentValidation; 
using bloom.api.Features.Auth.Dtos; 
public class LoginRequestValidator : AbstractValidator<LoginRequestDto>
{
    public LoginRequestValidator()
    {
        RuleFor(r => r.UsernameOrEmail)
            .NotEmpty();
        RuleFor(r => r.Password)
            .NotEmpty(); 
    }
}