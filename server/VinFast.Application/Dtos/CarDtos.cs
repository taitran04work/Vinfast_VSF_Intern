using VinFast.Domain.Enums;

namespace VinFast.Application.Dtos;

public sealed record CarSummaryDto(
    int Id,
    string Slug,
    string Name,
    CarType Type,
    string Tagline,
    long PriceFrom,
    int RangeKm,
    int Seats,
    string HeroImage,
    string CardImage);

public sealed record CarVersionDto(
    int Id,
    string Name,
    long Price,
    long BatteryPrice,
    long BatteryRentalMonthly,
    int RangeKm,
    int PowerKw,
    int TorqueNm,
    double Acceleration,
    IReadOnlyList<string> Features);

public sealed record CarColorDto(
    int Id,
    string Name,
    string Hex,
    string? AccentHex,
    PaintFinish Finish,
    long Surcharge);

public sealed record CarSpecDto(string Group, string Label, string Value);

public sealed record CarImageDto(string Url, string Alt, ImageKind Kind);

public sealed record CarDetailDto(
    int Id,
    string Slug,
    string Name,
    CarType Type,
    string Tagline,
    long PriceFrom,
    int RangeKm,
    int Seats,
    string HeroImage,
    string CardImage,
    string Description,
    string ModelUrl,
    string BodyMaterialName,
    string AccentMaterialName,
    long DepositAmount,
    IReadOnlyList<CarVersionDto> Versions,
    IReadOnlyList<CarColorDto> Colors,
    IReadOnlyList<CarSpecDto> Specs,
    IReadOnlyList<CarImageDto> Images);
