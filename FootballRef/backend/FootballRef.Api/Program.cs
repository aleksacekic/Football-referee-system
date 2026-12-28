using System.Text.Json;
using System.Text.Json.Serialization;
using FootballRef.Api.Auth;
using FootballRef.Api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddControllers().AddJsonOptions(options =>
{
    // Greske po poljima (errors) nose ista imena kao polja u zahtevu: firstName, a ne FirstName.
    options.JsonSerializerOptions.DictionaryKeyPolicy = JsonNamingPolicy.CamelCase;
    options.JsonSerializerOptions.Converters.Add(
        new JsonStringEnumConverter(new UpperSnakeNamingPolicy(), allowIntegerValues: false));
});
builder.Services.AddAppAuth(builder.Environment);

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
    app.MapOpenApi().AllowAnonymous();
}
else
{
    app.UseHttpsRedirection(); // u razvoju Vite prosledjuje /api preko http
}

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapControllers();

// Provera da API radi i da moze da se poveze sa bazom
app.MapGet("/health", async (AppDbContext db) =>
    await db.Database.CanConnectAsync()
        ? Results.Ok(new { database = "ok" })
        : Results.Json(new { database = "unavailable" }, statusCode: 503)).AllowAnonymous();

app.Run();
return 0;
