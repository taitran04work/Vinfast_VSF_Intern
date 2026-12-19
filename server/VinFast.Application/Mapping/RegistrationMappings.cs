using System.Globalization;
using VinFast.Application.Dtos;
using VinFast.Domain.Entities;
using VinFast.Domain.Enums;

namespace VinFast.Application.Mapping;

public static class RegistrationMappings
{
    public const string DateFormat = "yyyy-MM-dd";

    public static string FormatDate(DateOnly date) => date.ToString(DateFormat, CultureInfo.InvariantCulture);

    /// <summary>
    /// Dựng kết quả từ bản ghi đã lưu (giá lấy từ ảnh chụp lúc đặt cọc) để
    /// lần gửi lại cùng idempotencyKey trả về đúng kết quả cũ.
    /// </summary>
    public static RegistrationResult ToResult(this Registration r, string carName, string? versionName, string? colorName)
    {
        QuoteDto? quote = null;
        if (r.Type == RegistrationType.Deposit && r.BatteryOption is { } battery && r.Total is not null)
        {
            quote = new QuoteDto(
                carName,
                versionName ?? string.Empty,
                colorName ?? string.Empty,
                battery,
                r.BasePrice ?? 0,
                r.ColorSurcharge ?? 0,
                r.BatteryPrice ?? 0,
                r.Total.Value,
                r.MonthlyBatteryFee ?? 0,
                r.DepositAmount ?? 0);
        }

        return new RegistrationResult(
            r.Code,
            r.Type,
            carName,
            FormatDate(r.PreferredDate),
            quote,
            DateTime.SpecifyKind(r.CreatedAt, DateTimeKind.Utc));
    }
}
