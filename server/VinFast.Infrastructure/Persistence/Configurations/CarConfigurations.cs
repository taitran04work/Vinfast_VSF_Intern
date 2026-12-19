using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using VinFast.Domain.Entities;
using VinFast.Infrastructure.Persistence.Seed;

namespace VinFast.Infrastructure.Persistence.Configurations;

internal sealed class CarConfiguration : IEntityTypeConfiguration<Car>
{
    public void Configure(EntityTypeBuilder<Car> b)
    {
        b.ToTable("Cars");
        b.HasKey(x => x.Id);
        b.Property(x => x.Slug).HasMaxLength(100).IsRequired();
        b.HasIndex(x => x.Slug).IsUnique();
        b.Property(x => x.Name).HasMaxLength(100).IsRequired();
        b.Property(x => x.Type).HasConversion<string>().HasMaxLength(20);
        b.Property(x => x.Tagline).HasMaxLength(200).IsRequired();
        b.Property(x => x.Description).HasMaxLength(2000).IsRequired();
        b.Property(x => x.HeroImage).HasMaxLength(300).IsRequired();
        b.Property(x => x.CardImage).HasMaxLength(300).IsRequired();
        b.Property(x => x.ModelUrl).HasMaxLength(300).IsRequired();
        b.Property(x => x.BodyMaterialName).HasMaxLength(100).IsRequired();
        b.Property(x => x.AccentMaterialName).HasMaxLength(100).IsRequired();

        b.HasMany(x => x.Versions).WithOne(x => x.Car).HasForeignKey(x => x.CarId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(x => x.Colors).WithOne(x => x.Car).HasForeignKey(x => x.CarId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(x => x.Specs).WithOne().HasForeignKey(x => x.CarId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(x => x.Images).WithOne().HasForeignKey(x => x.CarId).OnDelete(DeleteBehavior.Cascade);

        b.HasData(SeedData.Cars.Select(c => new
        {
            c.Id,
            c.Slug,
            c.Name,
            c.Type,
            c.Tagline,
            c.Description,
            c.Seats,
            c.DepositAmount,
            c.HeroImage,
            c.CardImage,
            c.ModelUrl,
            c.BodyMaterialName,
            c.AccentMaterialName,
            c.SortOrder,
        }));
    }
}

internal sealed class CarVersionConfiguration : IEntityTypeConfiguration<CarVersion>
{
    /// <summary>Danh sách tính năng lưu dạng chuỗi phân tách bằng ký tự '|'.</summary>
    private const char FeatureSeparator = '|';

    public void Configure(EntityTypeBuilder<CarVersion> b)
    {
        b.ToTable("CarVersions");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(50).IsRequired();

        var converter = new ValueConverter<List<string>, string>(
            v => string.Join(FeatureSeparator, v),
            v => v.Split(FeatureSeparator, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList());
        var comparer = new ValueComparer<List<string>>(
            (a, c) => (a ?? new List<string>()).SequenceEqual(c ?? new List<string>()),
            v => v.Aggregate(0, (h, s) => HashCode.Combine(h, s.GetHashCode(StringComparison.Ordinal))),
            v => v.ToList());

        b.Property(x => x.Features)
            .HasConversion(converter, comparer)
            .HasMaxLength(2000)
            .IsRequired();

        b.HasData(SeedData.Versions.Select(v => new
        {
            v.Id,
            v.CarId,
            v.Name,
            v.Price,
            v.BatteryPrice,
            v.BatteryRentalMonthly,
            v.RangeKm,
            v.PowerKw,
            v.TorqueNm,
            v.Acceleration,
            v.Features,
            v.SortOrder,
        }));
    }
}

internal sealed class CarColorConfiguration : IEntityTypeConfiguration<CarColor>
{
    public void Configure(EntityTypeBuilder<CarColor> b)
    {
        b.ToTable("CarColors");
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).HasMaxLength(100).IsRequired();
        b.Property(x => x.Hex).HasMaxLength(7).IsRequired();
        b.Property(x => x.AccentHex).HasMaxLength(7);
        b.Property(x => x.Finish).HasConversion<string>().HasMaxLength(20);

        b.HasData(SeedData.Colors.Select(c => new
        {
            c.Id,
            c.CarId,
            c.Name,
            c.Hex,
            c.AccentHex,
            c.Finish,
            c.Surcharge,
            c.SortOrder,
        }));
    }
}

internal sealed class CarSpecConfiguration : IEntityTypeConfiguration<CarSpec>
{
    public void Configure(EntityTypeBuilder<CarSpec> b)
    {
        b.ToTable("CarSpecs");
        b.HasKey(x => x.Id);
        b.Property(x => x.Group).HasMaxLength(100).IsRequired();
        b.Property(x => x.Label).HasMaxLength(100).IsRequired();
        b.Property(x => x.Value).HasMaxLength(300).IsRequired();
        b.HasData(SeedData.Specs);
    }
}

internal sealed class CarImageConfiguration : IEntityTypeConfiguration<CarImage>
{
    public void Configure(EntityTypeBuilder<CarImage> b)
    {
        b.ToTable("CarImages");
        b.HasKey(x => x.Id);
        b.Property(x => x.Url).HasMaxLength(300).IsRequired();
        b.Property(x => x.Alt).HasMaxLength(200).IsRequired();
        b.Property(x => x.Kind).HasConversion<string>().HasMaxLength(20);
        b.HasData(SeedData.Images);
    }
}
