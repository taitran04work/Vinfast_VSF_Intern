using VinFast.Domain.Enums;

namespace VinFast.Domain.Entities;

public class Car
{
    public int Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public CarType Type { get; set; }
    public string Tagline { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int Seats { get; set; }
    public long DepositAmount { get; set; }
    public string HeroImage { get; set; } = string.Empty;
    public string CardImage { get; set; } = string.Empty;
    public string ModelUrl { get; set; } = string.Empty;
    public string BodyMaterialName { get; set; } = string.Empty;
    public string AccentMaterialName { get; set; } = string.Empty;
    public int SortOrder { get; set; }

    public List<CarVersion> Versions { get; set; } = [];
    public List<CarColor> Colors { get; set; } = [];
    public List<CarSpec> Specs { get; set; } = [];
    public List<CarImage> Images { get; set; } = [];
}
