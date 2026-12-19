using VinFast.Application.Dtos;
using VinFast.Domain.Entities;
using VinFast.Domain.Enums;

namespace VinFast.Application.Pricing;

/// <summary>
/// Logic tính giá duy nhất, dùng chung cho /api/quotes và đặt cọc.
/// Thuê pin: giá xe + phụ phí màu, phí thuê pin hằng tháng.
/// Mua pin: giá xe + phụ phí màu + giá pin, không phí thuê.
/// </summary>
public static class PriceCalculator
{
    public static QuoteDto Calculate(Car car, CarVersion version, CarColor color, BatteryOption batteryOption)
    {
        ArgumentNullException.ThrowIfNull(car);
        ArgumentNullException.ThrowIfNull(version);
        ArgumentNullException.ThrowIfNull(color);

        if (version.CarId != car.Id)
        {
            throw new ArgumentException("Phiên bản không thuộc mẫu xe.", nameof(version));
        }

        if (color.CarId != car.Id)
        {
            throw new ArgumentException("Màu không thuộc mẫu xe.", nameof(color));
        }

        var isBuy = batteryOption == BatteryOption.Buy;
        var batteryPrice = isBuy ? version.BatteryPrice : 0L;
        var monthlyFee = isBuy ? 0L : version.BatteryRentalMonthly;
        var total = checked(version.Price + color.Surcharge + batteryPrice);

        return new QuoteDto(
            CarName: car.Name,
            VersionName: version.Name,
            ColorName: color.Name,
            BatteryOption: batteryOption,
            BasePrice: version.Price,
            ColorSurcharge: color.Surcharge,
            BatteryPrice: batteryPrice,
            Total: total,
            MonthlyBatteryFee: monthlyFee,
            DepositAmount: car.DepositAmount);
    }
}
