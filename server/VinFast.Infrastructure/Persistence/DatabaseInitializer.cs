using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace VinFast.Infrastructure.Persistence;

public static partial class DatabaseInitializer
{
    /// <summary>
    /// Postgres → áp dụng migrations (MigrateAsync). SQLite → EnsureCreated (seed qua HasData).
    /// </summary>
    public static async Task InitializeDatabaseAsync(this IServiceProvider services, CancellationToken cancellationToken = default)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<VinFastDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger(typeof(DatabaseInitializer));

        if (db.Database.IsNpgsql())
        {
            LogMigrating(logger);
            await db.Database.MigrateAsync(cancellationToken);
        }
        else
        {
            var created = await db.Database.EnsureCreatedAsync(cancellationToken);
            LogEnsureCreated(logger, created);
        }
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Đang áp dụng EF Core migrations cho PostgreSQL…")]
    private static partial void LogMigrating(ILogger logger);

    [LoggerMessage(Level = LogLevel.Information, Message = "SQLite EnsureCreated – tạo mới: {Created}")]
    private static partial void LogEnsureCreated(ILogger logger, bool created);
}
