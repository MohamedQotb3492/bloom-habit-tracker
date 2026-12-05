namespace bloom.api.Common;

/// <summary>
/// TEMPORARY: always returns the seeded dev user (Id 1).
/// Replaced by the real JWT-based implementation on Day 3.
/// </summary>
public class StubCurrentUser : ICurrentUser
{
    public int UserId => 1;
}
