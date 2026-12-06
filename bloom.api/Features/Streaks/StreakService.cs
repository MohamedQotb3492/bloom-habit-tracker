using bloom.api.Common;
using bloom.api.Data;
using bloom.api.Data.Entities;
using bloom.api.Features.Streaks.Dtos;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Features.Streaks;

public record StreakResult<T>(T? Data, int StatusCode, string? Error = null);

public interface IStreakService
{
    Task<StreakUpdateResult> OnCheckInAddedAsync(int habitId, DateOnly date, CancellationToken ct = default);
    Task<StreakUpdateResult> OnCheckInRemovedAsync(int habitId, CancellationToken ct = default);
    Task<StreakResult<HabitStreakDto>> GetHabitStreakAsync(int habitId, CancellationToken ct = default);
    Task<StreakResult<UserStreaksSummaryDto>> GetUserSummaryAsync(CancellationToken ct = default);
    Task<StreakResult<List<BadgeCatalogItemDto>>> GetBadgeCatalogAsync(CancellationToken ct = default);
    Task<StreakResult<List<UserBadgeDto>>> GetMyBadgesAsync(int? habitId = null, CancellationToken ct = default);
}

public class StreakService(
    AppDbContext db,
    ICurrentUser currentUser,
    IPermissionService permissions) : IStreakService
{
    private static DateOnly Today() => DateOnly.FromDateTime(DateTime.UtcNow);

    public async Task<StreakUpdateResult> OnCheckInAddedAsync(
        int habitId,
        DateOnly date,
        CancellationToken ct = default)
    {
        var habit = await db.Habits
            .Include(h => h.Goal)
            .FirstOrDefaultAsync(h => h.Id == habitId, ct);

        if (habit is null)
            return new StreakUpdateResult();

        var qualifyingDates = await db.HabitLogs
            .AsNoTracking()
            .Where(l => l.HabitId == habitId && (l.Completed || (l.Amount.HasValue && l.Amount.Value > 0)))
            .Select(l => l.LogDate)
            .ToListAsync(ct);

        var today = Today();
        var calc = StreakCalculator.Calculate(qualifyingDates, today);

        habit.CurrentStreak = calc.CurrentStreak;
        habit.LongestStreak = Math.Max(habit.LongestStreak, calc.LongestStreak);
        habit.LastCheckInDate = calc.LastCheckInDate;

        var ownerUserId = habit.Goal.UserId;
        var streakForMilestones = Math.Max(habit.CurrentStreak, habit.LongestStreak);

        var eligibleBadges = await db.Badges
            .AsNoTracking()
            .Where(b => b.RequiredStreak <= streakForMilestones)
            .OrderBy(b => b.RequiredStreak)
            .ToListAsync(ct);

        var newlyEarnedEntities = new List<(UserBadge UserBadge, Badge Badge)>();

        if (eligibleBadges.Count > 0)
        {
            var existingBadgeIds = await db.UserBadges
                .AsNoTracking()
                .Where(ub => ub.UserId == ownerUserId && ub.HabitId == habitId)
                .Select(ub => ub.BadgeId)
                .ToHashSetAsync(ct);

            var earnedAt = DateTime.UtcNow;

            foreach (var badge in eligibleBadges)
            {
                if (existingBadgeIds.Contains(badge.Id))
                    continue;

                var userBadge = new UserBadge
                {
                    UserId = ownerUserId,
                    BadgeId = badge.Id,
                    HabitId = habitId,
                    EarnedAt = earnedAt
                };

                db.UserBadges.Add(userBadge);
                newlyEarnedEntities.Add((userBadge, badge));
            }
        }

        await db.SaveChangesAsync(ct);

        var newlyEarnedDtos = newlyEarnedEntities
            .Select(item => new UserBadgeDto
            {
                Id = item.UserBadge.Id,
                BadgeId = item.Badge.Id,
                BadgeName = item.Badge.Name,
                BadgeDescription = item.Badge.Description,
                RequiredStreak = item.Badge.RequiredStreak,
                HabitId = habit.Id,
                HabitTitle = habit.Title,
                EarnedAt = item.UserBadge.EarnedAt
            })
            .ToList();

        return new StreakUpdateResult
        {
            CurrentStreak = habit.CurrentStreak,
            LongestStreak = habit.LongestStreak,
            LastCheckInDate = habit.LastCheckInDate,
            NewlyEarnedBadges = newlyEarnedDtos
        };
    }

    public async Task<StreakUpdateResult> OnCheckInRemovedAsync(
        int habitId,
        CancellationToken ct = default)
    {
        var habit = await db.Habits
            .Include(h => h.Goal)
            .FirstOrDefaultAsync(h => h.Id == habitId, ct);

        if (habit is null)
            return new StreakUpdateResult();

        var qualifyingDates = await db.HabitLogs
            .AsNoTracking()
            .Where(l => l.HabitId == habitId && (l.Completed || (l.Amount.HasValue && l.Amount.Value > 0)))
            .Select(l => l.LogDate)
            .ToListAsync(ct);

        var calc = StreakCalculator.Calculate(qualifyingDates, Today());

        habit.CurrentStreak = calc.CurrentStreak;
        habit.LongestStreak = calc.LongestStreak;
        habit.LastCheckInDate = calc.LastCheckInDate;

        var ownerUserId = habit.Goal.UserId;

        await db.UserBadges
            .Where(ub => ub.UserId == ownerUserId
                && ub.HabitId == habitId
                && ub.Badge.RequiredStreak > habit.LongestStreak)
            .ExecuteDeleteAsync(ct);

        await db.SaveChangesAsync(ct);

        return new StreakUpdateResult
        {
            CurrentStreak = habit.CurrentStreak,
            LongestStreak = habit.LongestStreak,
            LastCheckInDate = habit.LastCheckInDate,
            NewlyEarnedBadges = []
        };
    }

    public async Task<StreakResult<HabitStreakDto>> GetHabitStreakAsync(
        int habitId,
        CancellationToken ct = default)
    {
        var userId = currentUser.UserId;

        if (!await permissions.CanViewHabitAsync(userId, habitId, ct))
            return Fail<HabitStreakDto>(StatusCodes.Status404NotFound, "Habit not found.");

        var habit = await db.Habits
            .AsNoTracking()
            .Where(h => h.Id == habitId)
            .Select(h => new
            {
                h.Id,
                h.Title,
                OwnerUserId = h.Goal.UserId,
                h.CurrentStreak,
                h.LongestStreak,
                h.LastCheckInDate
            })
            .FirstOrDefaultAsync(ct);

        if (habit is null)
            return Fail<HabitStreakDto>(StatusCodes.Status404NotFound, "Habit not found.");

        var today = Today();
        var effectiveCurrentStreak = StreakCalculator.GetEffectiveCurrentStreak(
            habit.CurrentStreak,
            habit.LastCheckInDate,
            today);

        var allBadges = await db.Badges
            .AsNoTracking()
            .OrderBy(b => b.RequiredStreak)
            .ToListAsync(ct);

        var earnedBadges = await db.UserBadges
            .AsNoTracking()
            .Where(ub => ub.HabitId == habitId && ub.UserId == habit.OwnerUserId)
            .OrderBy(ub => ub.Badge.RequiredStreak)
            .Select(ub => new UserBadgeDto
            {
                Id = ub.Id,
                BadgeId = ub.BadgeId,
                BadgeName = ub.Badge.Name,
                BadgeDescription = ub.Badge.Description,
                RequiredStreak = ub.Badge.RequiredStreak,
                HabitId = ub.HabitId,
                HabitTitle = habit.Title,
                EarnedAt = ub.EarnedAt
            })
            .ToListAsync(ct);

        var nextBadge = allBadges.FirstOrDefault(b => b.RequiredStreak > effectiveCurrentStreak);

        var dto = new HabitStreakDto
        {
            HabitId = habit.Id,
            HabitTitle = habit.Title,
            CurrentStreak = effectiveCurrentStreak,
            LongestStreak = habit.LongestStreak,
            LastCheckInDate = habit.LastCheckInDate,
            CheckedInToday = habit.LastCheckInDate == today,
            IsStreakActive = effectiveCurrentStreak > 0,
            NextMilestone = nextBadge is null ? null : ToBadgeDto(nextBadge),
            DaysToNextMilestone = nextBadge is null ? null : nextBadge.RequiredStreak - effectiveCurrentStreak,
            EarnedBadges = earnedBadges
        };

        return new StreakResult<HabitStreakDto>(dto, StatusCodes.Status200OK);
    }

    public async Task<StreakResult<UserStreaksSummaryDto>> GetUserSummaryAsync(CancellationToken ct = default)
    {
        var userId = currentUser.UserId;
        var today = Today();

        var habits = await db.Habits
            .AsNoTracking()
            .Where(h => h.Goal.UserId == userId)
            .OrderByDescending(h => h.CurrentStreak)
            .ThenBy(h => h.Id)
            .Select(h => new
            {
                h.Id,
                h.Title,
                h.GoalId,
                h.CurrentStreak,
                h.LongestStreak,
                h.LastCheckInDate
            })
            .ToListAsync(ct);

        var habitItems = habits
            .Select(h =>
            {
                var effectiveCurrent = StreakCalculator.GetEffectiveCurrentStreak(
                    h.CurrentStreak,
                    h.LastCheckInDate,
                    today);

                return new HabitStreakItemDto
                {
                    HabitId = h.Id,
                    HabitTitle = h.Title,
                    GoalId = h.GoalId,
                    CurrentStreak = effectiveCurrent,
                    LongestStreak = h.LongestStreak,
                    LastCheckInDate = h.LastCheckInDate,
                    CheckedInToday = h.LastCheckInDate == today,
                    IsStreakActive = effectiveCurrent > 0
                };
            })
            .OrderByDescending(h => h.CurrentStreak)
            .ThenByDescending(h => h.LongestStreak)
            .ThenBy(h => h.HabitId)
            .ToList();

        var bestCurrent = habitItems.Count > 0 ? habitItems.Max(h => h.CurrentStreak) : 0;
        var bestLongest = habitItems.Count > 0 ? habitItems.Max(h => h.LongestStreak) : 0;
        var activeCount = habitItems.Count(h => h.IsStreakActive);

        var totalBadgesEarned = await db.UserBadges
            .AsNoTracking()
            .CountAsync(ub => ub.UserId == userId, ct);

        var nextBadge = await db.Badges
            .AsNoTracking()
            .Where(b => b.RequiredStreak > bestCurrent)
            .OrderBy(b => b.RequiredStreak)
            .FirstOrDefaultAsync(ct);

        var summary = new UserStreaksSummaryDto
        {
            BestCurrentStreak = bestCurrent,
            BestLongestStreak = bestLongest,
            ActiveStreakHabitsCount = activeCount,
            TotalBadgesEarned = totalBadgesEarned,
            NextMilestone = nextBadge is null ? null : ToBadgeDto(nextBadge),
            DaysToNextMilestone = nextBadge is null ? null : nextBadge.RequiredStreak - bestCurrent,
            Habits = habitItems
        };

        return new StreakResult<UserStreaksSummaryDto>(summary, StatusCodes.Status200OK);
    }

    public async Task<StreakResult<List<BadgeCatalogItemDto>>> GetBadgeCatalogAsync(CancellationToken ct = default)
    {
        var userId = currentUser.UserId;

        var badges = await db.Badges
            .AsNoTracking()
            .OrderBy(b => b.RequiredStreak)
            .ToListAsync(ct);

        var earnedByBadgeId = await db.UserBadges
            .AsNoTracking()
            .Where(ub => ub.UserId == userId)
            .GroupBy(ub => ub.BadgeId)
            .Select(g => new
            {
                BadgeId = g.Key,
                Count = g.Count(),
                FirstEarnedAt = g.Min(ub => ub.EarnedAt)
            })
            .ToDictionaryAsync(x => x.BadgeId, ct);

        var catalog = badges.Select(b =>
        {
            earnedByBadgeId.TryGetValue(b.Id, out var earned);
            return new BadgeCatalogItemDto
            {
                Id = b.Id,
                Name = b.Name,
                Description = b.Description,
                RequiredStreak = b.RequiredStreak,
                IsEarned = earned is not null,
                EarnedCount = earned?.Count ?? 0,
                FirstEarnedAt = earned?.FirstEarnedAt
            };
        }).ToList();

        return new StreakResult<List<BadgeCatalogItemDto>>(catalog, StatusCodes.Status200OK);
    }

    public async Task<StreakResult<List<UserBadgeDto>>> GetMyBadgesAsync(
        int? habitId = null,
        CancellationToken ct = default)
    {
        var userId = currentUser.UserId;

        if (habitId.HasValue)
        {
            var habitExists = await db.Habits
                .AsNoTracking()
                .AnyAsync(h => h.Id == habitId.Value && h.Goal.UserId == userId, ct);

            if (!habitExists)
                return Fail<List<UserBadgeDto>>(StatusCodes.Status404NotFound, "Habit not found.");
        }

        var query = db.UserBadges
            .AsNoTracking()
            .Where(ub => ub.UserId == userId);

        if (habitId.HasValue)
            query = query.Where(ub => ub.HabitId == habitId.Value);

        var badges = await query
            .OrderByDescending(ub => ub.EarnedAt)
            .ThenByDescending(ub => ub.Badge.RequiredStreak)
            .Select(ub => new UserBadgeDto
            {
                Id = ub.Id,
                BadgeId = ub.BadgeId,
                BadgeName = ub.Badge.Name,
                BadgeDescription = ub.Badge.Description,
                RequiredStreak = ub.Badge.RequiredStreak,
                HabitId = ub.HabitId,
                HabitTitle = ub.Habit.Title,
                EarnedAt = ub.EarnedAt
            })
            .ToListAsync(ct);

        return new StreakResult<List<UserBadgeDto>>(badges, StatusCodes.Status200OK);
    }

    private static BadgeDto ToBadgeDto(Badge badge) => new()
    {
        Id = badge.Id,
        Name = badge.Name,
        Description = badge.Description,
        RequiredStreak = badge.RequiredStreak
    };

    private static StreakResult<T> Fail<T>(int statusCode, string error)
        => new(default, statusCode, error);
}
