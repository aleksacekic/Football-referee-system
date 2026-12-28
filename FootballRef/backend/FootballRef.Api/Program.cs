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

    using var scope = app.Services.CreateScope();
    var seeded = await DevSeeder.RunAsync(scope.ServiceProvider.GetRequiredService<AppDbContext>(), GetSeedPassword(app));
    Console.WriteLine(seeded ? "Seed done." : "Database already has data, nothing changed.");
    return 0;
}

// Javni demo: pri pokretanju sam napravi tabele i, ako je baza prazna, upise izmisljene podatke.
if (app.Configuration.GetValue<bool>("Demo:Enabled"))
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
    await DevSeeder.RunAsync(db, GetSeedPassword(app));
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}
else
{
    app.UseHttpsRedirection(); // u razvoju Vite prosledjuje /api preko http

    // Stranice iz Vite build-a (wwwroot); u razvoju ih daje Vite. Idu pre prijave, jer ih vidi svako.
    app.UseDefaultFiles();
    app.UseStaticFiles(new StaticFileOptions
    {
        // Imena u /assets se menjaju sa sadrzajem, pa browser sme da ih pamti; za HTML uvek pita.
        OnPrepareResponse = file => file.Context.Response.Headers.CacheControl =
            file.Context.Request.Path.StartsWithSegments("/assets") ? "public, max-age=31536000, immutable" : "no-cache",
    });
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

static string GetSeedPassword(WebApplication app) => app.Configuration["Seed:Password"]
    ?? throw new InvalidOperationException("Seed:Password is not configured.");
