namespace bloom.api.Common;

/// <summary>
/// The ONLY source of the current user's id. Never accept a userId from a request body.
/// </summary>
public interface ICurrentUser
{
    int UserId { get; }
}
