using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using VinFast.Application.Abstractions;
using VinFast.Infrastructure.Persistence;
using VinFast.Infrastructure.Services;

namespace VinFast.Infrastructure;

public enum DatabaseProvider
{
    Sqlite,
    Postgres,
}

public static class DependencyInjection
{
    public const string DefaultSqliteConnection = "Data Source=vinfast.dev.db";

    /// <summary>
    /// Đăng ký DbContext theo <c>Database:Provider</c>:
    /// <list type="bullet">
    /// <item><c>Sqlite</c> – file cục bộ (mặc định khi dev), đường dẫn tương đối tính từ content root.</item>
    /// <item><c>Postgres</c> – chuỗi kết nối <c>ConnectionStrings:Default</c> (env <c>ConnectionStrings__Default</c>).</item>
    /// </list>
    /// </summary>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration, string contentRootPath)
    {
        var provider = GetProvider(configuration);

        if (provider == DatabaseProvider.Postgres)
        {
            var connectionString = configuration.GetConnectionString("Default");
            if (string.IsNullOrWhiteSpace(connectionString))
            {
                throw new InvalidOperationException(
                    "Database:Provider = Postgres nhưng thiếu ConnectionStrings:Default (đặt biến môi trường ConnectionStrings__Default).");
            }

            services.AddDbContext<VinFastDbContext>(o => o.UseNpgsql(connectionString, npgsql => npgsql.EnableRetryOnFailure(3)));
        }
        else
        {
            var builder = new SqliteConnectionStringBuilder(configuration.GetConnectionString("Sqlite") ?? DefaultSqliteConnection);
            if (!string.IsNullOrEmpty(builder.DataSource)
                && builder.DataSource != ":memory:"
                && !Path.IsPathRooted(builder.DataSource))
            {
                builder.DataSource = Path.Combine(contentRootPath, builder.DataSource);
            }

            var sqliteConnection = builder.ToString();
            services.AddDbContext<VinFastDbContext>(o => o.UseSqlite(sqliteConnection));
        }

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<VinFastDbContext>());
        services.AddScoped<IRegistrationCodeGenerator, RegistrationCodeGenerator>();
        return services;
    }

    public static DatabaseProvider GetProvider(IConfiguration configuration)
    {
        var value = configuration["Database:Provider"];
        if (string.IsNullOrWhiteSpace(value))
        {
            return DatabaseProvider.Sqlite;
        }

        return Enum.TryParse<DatabaseProvider>(value, ignoreCase: true, out var provider)
            ? provider
            : throw new InvalidOperationException($"Database:Provider '{value}' không hợp lệ (Sqlite | Postgres).");
    }
}
