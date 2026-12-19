using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using VinFast.Infrastructure.Persistence;

namespace VinFast.Tests;

/// <summary>TimeProvider cố định để test ngày/giờ.</summary>
public sealed class FixedTimeProvider(DateTimeOffset utcNow) : TimeProvider
{
    public DateTimeOffset UtcNow { get; set; } = utcNow;

    public override DateTimeOffset GetUtcNow() => UtcNow;
}

/// <summary>SQLite in-memory đã seed (EnsureCreated + HasData). Mỗi instance là một DB riêng.</summary>
public sealed class SqliteTestDb : IDisposable
{
    private readonly SqliteConnection _connection;

    public SqliteTestDb()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();
        using var ctx = CreateContext();
        ctx.Database.EnsureCreated();
    }

    public VinFastDbContext CreateContext() =>
        new(new DbContextOptionsBuilder<VinFastDbContext>().UseSqlite(_connection).Options);

    public void Dispose() => _connection.Dispose();
}
