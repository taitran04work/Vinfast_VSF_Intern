using VinFast.Domain.Enums;

namespace VinFast.Domain.Entities;

public class CarImage
{
    public int Id { get; set; }
    public int CarId { get; set; }
    public string Url { get; set; } = string.Empty;
    public string Alt { get; set; } = string.Empty;
    public ImageKind Kind { get; set; }
    public int SortOrder { get; set; }
}
