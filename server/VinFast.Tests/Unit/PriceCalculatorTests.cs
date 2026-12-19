using VinFast.Application.Pricing;
using VinFast.Domain.Entities;
using VinFast.Domain.Enums;
using VinFast.Infrastructure.Persistence.Seed;

namespace VinFast.Tests.Unit;

public class PriceCalculatorTests
{
    private static readonly Car Car = new() { Id = 1, Name = "VinFast VF 8", DepositAmount = 50_000_000 };

    private static readonly CarVersion Version = new()
    {
        Id = 10,
        CarId = 1,
        Name = "Eco",
        Price = 1_019_000_000,
        BatteryPrice = 200_000_000,
        BatteryRentalMonthly = 3_400_000,
    };

    private static readonly CarColor FreeColor = new() { Id = 20, CarId = 1, Name = "Trắng Brahminy", Hex = "#F2F2EF", Surcharge = 0 };

    [Fact]
    public void Rent_excludes_battery_price_and_includes_monthly_fee()
    {
        var q = PriceCalculator.Calculate(Car, Version, FreeColor, BatteryOption.Rent);

        Assert.Equal(1_019_000_000, q.BasePrice);
        Assert.Equal(0, q.BatteryPrice);
        Assert.Equal(3_400_000, q.MonthlyBatteryFee);
        Assert.Equal(1_019_000_000, q.Total);
        Assert.Equal(50_000_000, q.DepositAmount);
        Assert.Equal("VND", q.Currency);
        Assert.Equal(BatteryOption.Rent, q.BatteryOption);
    }

    [Fact]
    public void Buy_adds_battery_price_and_has_no_monthly_fee()
    {
        var q = PriceCalculator.Calculate(Car, Version, FreeColor, BatteryOption.Buy);

        Assert.Equal(200_000_000, q.BatteryPrice);
        Assert.Equal(0, q.MonthlyBatteryFee);
        Assert.Equal(1_219_000_000, q.Total);
    }

    [Fact]
    public void Color_surcharge_is_added_to_total()
    {
        var red = new CarColor { Id = 21, CarId = 1, Name = "Đỏ Crimson", Hex = "#9E1B24", Surcharge = 12_000_000 };

        var rent = PriceCalculator.Calculate(Car, Version, red, BatteryOption.Rent);
        var buy = PriceCalculator.Calculate(Car, Version, red, BatteryOption.Buy);

        Assert.Equal(12_000_000, rent.ColorSurcharge);
        Assert.Equal(1_031_000_000, rent.Total);
        Assert.Equal(1_231_000_000, buy.Total);
    }

    [Fact]
    public void Two_tone_color_uses_its_surcharge_like_any_color()
    {
        // VF 9 – Bạc Desat mui đen (hai tông), phụ phí 20.000.000
        var vf9 = SeedData.Cars.Single(c => c.Slug == "vf-9");
        var plus = SeedData.Versions.Single(v => v.CarId == vf9.Id && v.Name == "Plus");
        var twoTone = SeedData.Colors.Single(c => c.CarId == vf9.Id && c.AccentHex != null);

        var q = PriceCalculator.Calculate(vf9, plus, twoTone, BatteryOption.Buy);

        Assert.Equal("#0E0F11", twoTone.AccentHex);
        Assert.Equal(20_000_000, q.ColorSurcharge);
        Assert.Equal(1_699_000_000 + 20_000_000 + 300_000_000, q.Total);
        Assert.Equal("Bạc Desat", q.ColorName);
    }

    [Fact]
    public void Throws_when_version_or_color_belongs_to_another_car()
    {
        var otherColor = new CarColor { Id = 99, CarId = 2, Name = "X" };
        var otherVersion = new CarVersion { Id = 98, CarId = 2, Name = "Y" };

        Assert.Throws<ArgumentException>(() => PriceCalculator.Calculate(Car, Version, otherColor, BatteryOption.Rent));
        Assert.Throws<ArgumentException>(() => PriceCalculator.Calculate(Car, otherVersion, FreeColor, BatteryOption.Rent));
    }
}
