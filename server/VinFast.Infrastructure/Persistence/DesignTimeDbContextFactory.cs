using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace VinFast.Infrastructure.Persistence;

/// <summary>
/// Dùng cho dotnet-ef: migrations chỉ sinh cho PostgreSQL. Chuỗi kết nối giả – không cần DB thật để add migration.
/// (SQLite dev dùng EnsureCreated nên không cần migration.)
/// </summary>
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<VinFastDbContext>
{
    public VinFastDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Default")
            ?? "Host=localhost;Port=5432;Database=vinfast;Username=vinfast;Password=design-time-only";

        var options = new DbContextOptionsBuilder<VinFastDbContext>()
            .UseNpgsql(connectionString)
            .Options;

        return new VinFastDbContext(options);
    }
}
