using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace bloom.api.Common;

public class CurrentUser(IHttpContextAccessor httpContextAccessor) : ICurrentUser
{
    public int UserId
    {
        get
        {
            var principal = httpContextAccessor.HttpContext?.User;
            var rawId = principal?.FindFirstValue(JwtRegisteredClaimNames.Sub)
                ?? principal?.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!int.TryParse(rawId, out var userId))
                throw new UnauthorizedAccessException("User is not authenticated.");

            return userId;
        }
    }
}
