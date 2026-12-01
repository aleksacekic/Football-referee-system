using FootballRef.Api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException("Connection string 'Default' is not configured.");

builder.Services.AddDbContext<AppDbContext>(options => options
    .UseNpgsql(connectionString)
    .UseSnakeCaseNamingConvention());

var app = builder.Build();

// dotnet run -- --seed : upisuje pocetne podatke i zavrsava
if (args.Contains("--seed"))
{
    if (!app.Environment.IsDevelopment())
    {
        Console.Error.WriteLine("Seed is only allowed in Development.");
        return 1;
    }

    var password = app.Configuration["Seed:Password"]
        ?? throw new InvalidOperationException("Seed:Password is not configured.");
    using var scope = app.Services.CreateScope();
    var seeded = await DevSeeder.RunAsync(scope.ServiceProvider.GetRequiredService<AppDbContext>(), password);
    Console.WriteLine(seeded ? "Seed done." : "Database already has data, nothing changed.");
    return 0;
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

// Provera da API radi i da moze da se poveze sa bazom
app.MapGet("/health", async (AppDbContext db) =>
    await db.Database.CanConnectAsync()
        ? Results.Ok(new { database = "ok" })
        : Results.Json(new { database = "unavailable" }, statusCode: 503));

app.Run();
return 0;
