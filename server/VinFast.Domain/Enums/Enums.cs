namespace VinFast.Domain.Enums;

public enum CarType
{
    SUV,
    Mini,
    MPV,
}

public enum PaintFinish
{
    Gloss,
    Metallic,
    Matte,
}

/// <summary>Thuê pin (Rent) hoặc mua pin (Buy).</summary>
public enum BatteryOption
{
    Rent,
    Buy,
}

public enum RegistrationType
{
    TestDrive,
    Deposit,
}

public enum ImageKind
{
    Exterior,
    Interior,
    Detail,
}
