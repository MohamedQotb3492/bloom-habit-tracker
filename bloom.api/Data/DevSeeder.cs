using bloom.api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Data;

/// <summary>
/// Development-only seed data. Runs automatically on `dotnet ef database update`
/// (via UseSeeding / UseAsyncSeeding in Program.cs). Creates the user that
/// StubCurrentUser (UserId = 1) points to.
/// </summary>
public static class DevSeeder
{
    private static AppUser StubUser() => new()
    {
        Name = "Dev User",
        Username = "devuser",
        Email = "dev@bloom.local",
        // Placeholder: this user cannot log in. Real hashing arrives with auth (Day 3).
        PasswordHash = "not-a-real-hash",
        CreatedAt = DateTime.UtcNow
    };

    public static void Seed(DbContext context)
    {
        var users = context.Set<AppUser>();
        if (users.Any()) return;

        users.Add(StubUser());
        context.SaveChanges();
    }

    public static async Task SeedAsync(DbContext context, CancellationToken ct)
    {
        var users = context.Set<AppUser>();
        if (await users.AnyAsync(ct)) return;

        users.Add(StubUser());
        await context.SaveChangesAsync(ct);
    }
}
