using VinFast.Domain.Enums;

namespace VinFast.Domain.Entities;

public class Registration
{
    public int Id { get; set; }

    /// <summary>Mã đăng ký dạng VF-yyyyMMdd-NNNN (duy nhất, ngày theo giờ Việt Nam).</summary>
    public string Code { get; set; } = string.Empty;

    public RegistrationType Type { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Province { get; set; } = string.Empty;

    public int CarId { get; set; }
    public Car? Car { get; set; }
    public int? VersionId { get; set; }
    public CarVersion? Version { get; set; }
    public int? ColorId { get; set; }
    public CarColor? Color { get; set; }
    public BatteryOption? BatteryOption { get; set; }

    // Ảnh chụp báo giá tại thời điểm đặt cọc (server tự tính), null với TestDrive.
    public long? BasePrice { get; set; }
    public long? ColorSurcharge { get; set; }
    public long? BatteryPrice { get; set; }
    public long? Total { get; set; }
    public long? MonthlyBatteryFee { get; set; }
    public long? DepositAmount { get; set; }

    public DateOnly PreferredDate { get; set; }
    public string? Note { get; set; }

    /// <summary>Khóa chống gửi trùng do client sinh (duy nhất).</summary>
    public string IdempotencyKey { get; set; } = string.Empty;

    /// <summary>Thời điểm tạo (UTC).</summary>
    public DateTime CreatedAt { get; set; }
}
