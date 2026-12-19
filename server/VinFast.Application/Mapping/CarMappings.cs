using VinFast.Application.Dtos;
using VinFast.Domain.Entities;

namespace VinFast.Application.Mapping;

/// <summary>Mapping thủ công entity → DTO (không dùng AutoMapper).</summary>
public static class CarMappings
{
    public static CarSummaryDto ToSummaryDto(this Car car) => new(
        car.Id,
        car.Slug,
        car.Name,
        car.Type,
        car.Tagline,
        PriceFrom(car),
        MaxRange(car),
        car.Seats,
        car.HeroImage,
        car.CardImage);

    public static CarDetailDto ToDetailDto(this Car car) => new(
        car.Id,
        car.Slug,
        car.Name,
        car.Type,
        car.Tagline,
        PriceFrom(car),
        MaxRange(car),
        car.Seats,
        car.HeroImage,
        car.CardImage,
        car.Description,
        car.ModelUrl,
        car.BodyMaterialName,
        car.AccentMaterialName,
        car.DepositAmount,
        car.Versions.OrderBy(v => v.SortOrder).ThenBy(v => v.Id).Select(ToDto).ToList(),
        car.Colors.OrderBy(c => c.SortOrder).ThenBy(c => c.Id).Select(ToDto).ToList(),
        car.Specs.OrderBy(s => s.SortOrder).ThenBy(s => s.Id).Select(s => new CarSpecDto(s.Group, s.Label, s.Value)).ToList(),
        car.Images.OrderBy(i => i.SortOrder).ThenBy(i => i.Id).Select(i => new CarImageDto(i.Url, i.Alt, i.Kind)).ToList());

    public static CarVersionDto ToDto(this CarVersion v) => new(
        v.Id,
        v.Name,
        v.Price,
        v.BatteryPrice,
        v.BatteryRentalMonthly,
        v.RangeKm,
        v.PowerKw,
        v.TorqueNm,
        v.Acceleration,
        v.Features.ToList());

    public static CarColorDto ToDto(this CarColor c) => new(c.Id, c.Name, c.Hex, c.AccentHex, c.Finish, c.Surcharge);

    private static long PriceFrom(Car car) => car.Versions.Count == 0 ? 0 : car.Versions.Min(v => v.Price);

    private static int MaxRange(Car car) => car.Versions.Count == 0 ? 0 : car.Versions.Max(v => v.RangeKm);
}
