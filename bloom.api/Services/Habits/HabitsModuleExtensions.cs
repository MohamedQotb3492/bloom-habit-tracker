namespace bloom.api.Services.Habits;

public static class HabitsModuleExtensions
{
    public static IServiceCollection AddHabitsModule(this IServiceCollection services)
    {
        services.AddScoped<IHabitService, HabitService>();
        return services;
    }
}
