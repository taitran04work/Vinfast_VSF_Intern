using VinFast.Domain.Enums;

namespace VinFast.Application.Dtos;

/// <summary>Body của POST /api/quotes. Các trường nullable để validator trả thông điệp tiếng Việt khi thiếu.</summary>
public sealed record QuoteRequest(string? Slug, int? VersionId, int? ColorId, BatteryOption? BatteryOption);

public sealed record QuoteDto(
    string CarName,
    string VersionName,
    string ColorName,
    BatteryOption BatteryOption,
    long BasePrice,
    long ColorSurcharge,
    long BatteryPrice,
    long Total,
    long MonthlyBatteryFee,
    long DepositAmount,
    string Currency = QuoteDto.Vnd)
{
    public const string Vnd = "VND";
}
