namespace VinFast.Domain.Entities;

public class CarSpec
{
    public int Id { get; set; }
    public int CarId { get; set; }
    public string Group { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public int SortOrder { get; set; }
}
