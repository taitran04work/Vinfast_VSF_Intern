using VinFast.Domain.Enums;

namespace VinFast.Domain.Entities;

public class CarColor
{
    public int Id { get; set; }
    public int CarId { get; set; }
    public Car? Car { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Hex { get; set; } = string.Empty;

    /// <summary>Màu mui / điểm nhấn cho xe hai tông; null = cùng màu thân.</summary>
    public string? AccentHex { get; set; }

    public PaintFinish Finish { get; set; }
    public long Surcharge { get; set; }
    public int SortOrder { get; set; }
}
