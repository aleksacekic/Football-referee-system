using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace FootballRef.Api.Data;

// Svi enumi se u bazi cuvaju kao tekst (ASSISTANT_1, FIRST_HALF...), istim
// nazivima koje koristi frontend, uz CHECK da kolona primi samo te vrednosti.
public static partial class EnumMapping
{
    [GeneratedRegex("(?<=[a-z])(?=[A-Z0-9])")]
    private static partial Regex WordBoundary();

    public static string ToSnake(string name) => WordBoundary().Replace(name, "_").ToLowerInvariant();

    private static string ToDb<T>(T value) where T : struct, Enum => ToSnake(value.ToString()).ToUpperInvariant();

    private static T FromDb<T>(string value) where T : struct, Enum =>
        Enum.GetValues<T>().First(v => ToDb(v) == value);

    private sealed class Converter<T>() : ValueConverter<T, string>(v => ToDb(v), v => FromDb<T>(v))
        where T : struct, Enum;

    public static void Apply(ModelBuilder builder)
    {
        foreach (var entity in builder.Model.GetEntityTypes().ToList())
        {
            foreach (var property in entity.GetProperties().ToList())
            {
                var type = Nullable.GetUnderlyingType(property.ClrType) ?? property.ClrType;
                if (!type.IsEnum) continue;

                var converter = (ValueConverter)Activator.CreateInstance(typeof(Converter<>).MakeGenericType(type))!;
                property.SetValueConverter(converter);
                property.SetMaxLength(30);

                var column = ToSnake(property.Name);
                var values = Enum.GetValues(type).Cast<object>().Select(v => $"'{converter.ConvertToProvider(v)}'");
                entity.AddCheckConstraint(
                    $"ck_{entity.GetTableName()}_{column}_values",
                    $"{column} IN ({string.Join(", ", values)})");
            }
        }
    }
}
