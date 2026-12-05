using bloom.api.Common;
using bloom.api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseSqlServer(builder.Configuration.GetConnectionString("Default"));

    if (builder.Environment.IsDevelopment())
    {
        // Seeds the stub user (Id 1) when running `dotnet ef database update`.
        options.UseSeeding((context, _) => DevSeeder.Seed(context));
        options.UseAsyncSeeding((context, _, ct) => DevSeeder.SeedAsync(context, ct));
    }
});

// TEMPORARY: replaced by the real JWT implementation on Day 3.
builder.Services.AddScoped<ICurrentUser, StubCurrentUser>();

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
