using bloom.api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Friendship> Friendships => Set<Friendship>();
    public DbSet<Goal> Goals => Set<Goal>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Habit> Habits => Set<Habit>();
    public DbSet<HabitLog> HabitLogs => Set<HabitLog>();
    public DbSet<Badge> Badges => Set<Badge>();
    public DbSet<UserBadge> UserBadges => Set<UserBadge>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Store every enum as a string ("Medium", not 1).
        configurationBuilder.Properties<Visibility>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<Priority>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<HabitType>().HaveConversion<string>().HaveMaxLength(20);
        configurationBuilder.Properties<FriendshipStatus>().HaveConversion<string>().HaveMaxLength(20);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // ---------- AppUser ----------
        modelBuilder.Entity<AppUser>(e =>
        {
            e.Property(u => u.Name).HasMaxLength(100);
            e.Property(u => u.Username).HasMaxLength(50);   // nvarchar(max) cannot be indexed
            e.Property(u => u.Email).HasMaxLength(256);
            e.HasIndex(u => u.Username).IsUnique();
            e.HasIndex(u => u.Email).IsUnique();
        });

        // ---------- Friendship (two FKs to AppUser) ----------
        modelBuilder.Entity<Friendship>(e =>
        {
            e.HasOne(f => f.Requester)
                .WithMany(u => u.SentRequests)
                .HasForeignKey(f => f.RequesterId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(f => f.Receiver)
                .WithMany(u => u.ReceivedRequests)
                .HasForeignKey(f => f.ReceiverId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- Goal ----------
        modelBuilder.Entity<Goal>(e =>
        {
            e.Property(g => g.Title).HasMaxLength(200);
            e.Property(g => g.Description).HasMaxLength(1000);

            e.HasOne(g => g.User)
                .WithMany(u => u.Goals)
                .HasForeignKey(g => g.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // ---------- Category ----------
        modelBuilder.Entity<Category>(e =>
        {
            e.Property(c => c.Name).HasMaxLength(100);
        });

        // ---------- Habit ----------
        modelBuilder.Entity<Habit>(e =>
        {
            e.Property(h => h.Title).HasMaxLength(200);
            e.Property(h => h.Description).HasMaxLength(1000);
            e.Property(h => h.Unit).HasMaxLength(50);

            e.HasOne(h => h.Goal)
                .WithMany(g => g.Habits)
                .HasForeignKey(h => h.GoalId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(h => h.Category)
                .WithMany(c => c.Habits)
                .HasForeignKey(h => h.CategoryId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ---------- HabitLog ----------
        modelBuilder.Entity<HabitLog>(e =>
        {
            e.Property(l => l.Amount).HasPrecision(18, 2);
            e.Property(l => l.Note).HasMaxLength(500);

            // One check-in per habit per day.
            e.HasIndex(l => new { l.HabitId, l.LogDate }).IsUnique();

            e.HasOne(l => l.Habit)
                .WithMany(h => h.Logs)
                .HasForeignKey(l => l.HabitId)
                .OnDelete(DeleteBehavior.Cascade);

            // Restrict: avoids "multiple cascade paths" (User -> Goal -> Habit -> HabitLog).
            e.HasOne(l => l.User)
                .WithMany(u => u.HabitLogs)
                .HasForeignKey(l => l.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- UserBadge ----------
        modelBuilder.Entity<UserBadge>(e =>
        {
            e.HasOne(ub => ub.User)
                .WithMany(u => u.UserBadges)
                .HasForeignKey(ub => ub.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(ub => ub.Habit)
                .WithMany(h => h.UserBadges)
                .HasForeignKey(ub => ub.HabitId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(ub => ub.Badge)
                .WithMany(b => b.UserBadges)
                .HasForeignKey(ub => ub.BadgeId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // ---------- Badge (seeded) ----------
        modelBuilder.Entity<Badge>(e =>
        {
            e.Property(b => b.Name).HasMaxLength(100);
            e.Property(b => b.Description).HasMaxLength(500);
            e.HasIndex(b => b.RequiredStreak).IsUnique();

            e.HasData(
                new Badge { Id = 1, Name = "3-Day Streak", Description = "Checked in 3 days in a row.", RequiredStreak = 3 },
                new Badge { Id = 2, Name = "1-Week Streak", Description = "Checked in 7 days in a row.", RequiredStreak = 7 },
                new Badge { Id = 3, Name = "30-Day Streak", Description = "Checked in 30 days in a row.", RequiredStreak = 30 },
                new Badge { Id = 4, Name = "90-Day Streak", Description = "Checked in 90 days in a row.", RequiredStreak = 90 },
                new Badge { Id = 5, Name = "180-Day Streak", Description = "Checked in 180 days in a row.", RequiredStreak = 180 },
                new Badge { Id = 6, Name = "360-Day Streak", Description = "Checked in 360 days in a row.", RequiredStreak = 360 },
                new Badge { Id = 7, Name = "720-Day Streak", Description = "Checked in 720 days in a row.", RequiredStreak = 720 },
                new Badge { Id = 8, Name = "1000-Day Streak", Description = "Checked in 1000 days in a row.", RequiredStreak = 1000 }
            );
        });
    }
}
