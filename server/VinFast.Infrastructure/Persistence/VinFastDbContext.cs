using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using VinFast.Application.Abstractions;
using VinFast.Domain.Entities;

namespace VinFast.Infrastructure.Persistence;

public sealed class VinFastDbContext(DbContextOptions<VinFastDbContext> options) : DbContext(options), IAppDbContext
{
    public DbSet<Car> Cars => Set<Car>();
    public DbSet<CarVersion> CarVersions => Set<CarVersion>();
    public DbSet<CarColor> CarColors => Set<CarColor>();
    public DbSet<CarSpec> CarSpecs => Set<CarSpec>();
    public DbSet<CarImage> CarImages => Set<CarImage>();
    public DbSet<Registration> Registrations => Set<Registration>();

    public void ClearChangeTracker() => ChangeTracker.Clear();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(VinFastDbContext).Assembly);
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Mọi DateTime lưu/đọc dưới dạng UTC (SQLite không giữ Kind).
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
    }

    private sealed class UtcDateTimeConverter() : ValueConverter<DateTime, DateTime>(
        v => v.Kind == DateTimeKind.Utc ? v : v.ToUniversalTime(),
        v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
}
