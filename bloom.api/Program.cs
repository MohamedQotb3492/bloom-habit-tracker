using System.Reflection;
using System.Text;
using bloom.api.Common;
using bloom.api.Data;
using bloom.api.Features.Auth;
using bloom.api.Features.Friends;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using bloom.api.Features.CheckIns;
using bloom.api.Features.Streaks;
using bloom.api.Features.Users;
using bloom.api.Services.Habits;

var builder = WebApplication.CreateBuilder(args);

// "Today" for check-ins/streaks follows this time zone (default Africa/Cairo), not UTC.
AppClock.Configure(builder.Configuration["App:TimeZone"]);

// Add services to the container.

var defaultConnectionString = builder.Configuration.GetConnectionString("Default");
if (!EF.IsDesignTime && string.IsNullOrWhiteSpace(defaultConnectionString))
{
    throw new InvalidOperationException(
        "ConnectionStrings:Default is missing. Set it in appsettings / user-secrets, or in Azure App Service under Connection strings with name 'Default'.");
}

builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseSqlServer(defaultConnectionString);

    if (builder.Environment.IsDevelopment())
    {
        // Seeds the stub user (Id 1) when running `dotnet ef database update`.
        options.UseSeeding((context, _) => DevSeeder.Seed(context));
        options.UseAsyncSeeding((context, _, ct) => DevSeeder.SeedAsync(context, ct));
    }
});

// JWT configuration
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));
var jwtOptions = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();

if (!EF.IsDesignTime && (string.IsNullOrWhiteSpace(jwtOptions.Key) || Encoding.UTF8.GetByteCount(jwtOptions.Key) < 32))
{
    throw new InvalidOperationException(
        "Jwt:Key is missing or shorter than 32 bytes. Set it with: dotnet user-secrets set \"Jwt:Key\" \"<32+ char secret>\" in bloom.api/");
}

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidAudience = jwtOptions.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Key)),
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });

// Require authentication on every controller endpoint by default (opt out with [AllowAnonymous]).
builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IPermissionService, PermissionService>();
builder.Services.AddScoped<IFriendService, FriendService>();
builder.Services.AddScoped<ICheckInService, CheckInService>();
builder.Services.AddScoped<IStreakService, StreakService>();
builder.Services.AddHabitsModule();
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Bloom Habit Tracker API",
        Version = "v1",
        Description = "Collaborative habit tracker API for managing goals, daily habit check-ins, streaks, milestone badges, and shared friend goals."
    });

    var xmlFile = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
    if (File.Exists(xmlPath))
    {
        options.IncludeXmlComments(xmlPath);
    }

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Paste your JWT token here (no 'Bearer ' prefix needed)."
    });

    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", document)] = []
    });
});

var app = builder.Build();

// Configure the HTTP request pipeline.
app.UseExceptionHandler();

if (app.Environment.IsDevelopment() || builder.Configuration.GetValue("Swagger:Enabled", true))
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// Serve the built React frontend from wwwroot/ in production (before auth fallback policy).
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Return JSON 404 for unknown /api/* routes; fall back all other routes to React's index.html.
app.Map("/api/{**slug}", () => Results.Problem(detail: "API endpoint not found.", statusCode: StatusCodes.Status404NotFound))
    .AllowAnonymous();
app.MapFallbackToFile("index.html").AllowAnonymous();

app.Run();
