namespace VinFast.Domain.Entities;

public class CarVersion
{
    public int Id { get; set; }
    public int CarId { get; set; }
    public Car? Car { get; set; }
    public string Name { get; set; } = string.Empty;

    /// <summary>Giá xe khi thuê pin (VNĐ, gồm VAT).</summary>
    public long Price { get; set; }

    /// <summary>Số tiền cộng thêm khi mua pin.</summary>
    public long BatteryPrice { get; set; }

    public long BatteryRentalMonthly { get; set; }
    public int RangeKm { get; set; }
    public int PowerKw { get; set; }
    public int TorqueNm { get; set; }

    /// <summary>Thời gian tăng tốc 0–100 km/h (giây).</summary>
    public double Acceleration { get; set; }

    public List<string> Features { get; set; } = [];
    public int SortOrder { get; set; }
}
