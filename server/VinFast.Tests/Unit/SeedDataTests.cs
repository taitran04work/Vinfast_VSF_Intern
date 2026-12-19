using VinFast.Domain.Enums;
using VinFast.Infrastructure.Persistence.Seed;

namespace VinFast.Tests.Unit;

public class SeedDataTests
{
    [Fact]
    public void Seven_cars_each_with_2_versions_6_colors_16_specs_6_images()
    {
        Assert.Equal(["vf-3", "vf-5", "vf-6", "vf-7", "vf-8", "vf-9", "limo-green"], SeedData.Cars.Select(c => c.Slug));

        foreach (var car in SeedData.Cars)
        {
            Assert.Equal(2, SeedData.Versions.Count(v => v.CarId == car.Id));
            Assert.Equal(6, SeedData.Colors.Count(c => c.CarId == car.Id));
            Assert.Equal(16, SeedData.Specs.Count(s => s.CarId == car.Id));
            Assert.Equal(6, SeedData.Images.Count(i => i.CarId == car.Id));
            Assert.Equal("/models/vf-concept.glb", car.ModelUrl);
            Assert.Equal("Paint 1", car.BodyMaterialName);
            Assert.Equal("Paint 2", car.AccentMaterialName);
            Assert.Equal($"/images/cars/{car.Slug}/hero.webp", car.HeroImage);
        }
    }

    [Fact]
    public void Matches_contract_samples()
    {
        var limo = SeedData.Cars.Single(c => c.Slug == "limo-green");
        Assert.Equal(CarType.MPV, limo.Type);
        Assert.Equal(7, limo.Seats);

        var vf3 = SeedData.Cars.Single(c => c.Slug == "vf-3");
        var vf3Colors = SeedData.Colors.Where(c => c.CarId == vf3.Id).ToList();
        Assert.Equal("Vàng Summer", vf3Colors[0].Name);
        Assert.Equal("Trắng Brahminy", vf3Colors[3].Name);
        Assert.Equal("#F2F2EF", vf3Colors[3].Hex);
        Assert.Equal(("#1464F4", "#F2F2EF", 8_000_000L), (vf3Colors[5].Hex, vf3Colors[5].AccentHex, vf3Colors[5].Surcharge));

        var vf7Plus = SeedData.Versions.Single(v => v.CarId == SeedData.Cars.Single(c => c.Slug == "vf-7").Id && v.Name == "Plus");
        Assert.Equal((949_000_000L, 150_000_000L, 2_700_000L, 431, 260, 500, 5.8),
            (vf7Plus.Price, vf7Plus.BatteryPrice, vf7Plus.BatteryRentalMonthly, vf7Plus.RangeKm, vf7Plus.PowerKw, vf7Plus.TorqueNm, vf7Plus.Acceleration));
    }
}
