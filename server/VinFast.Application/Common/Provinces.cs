using System.Text;

namespace VinFast.Application.Common;

/// <summary>34 tỉnh/thành sau sắp xếp đơn vị hành chính (từ 01/07/2025). Danh sách dùng chung với client.</summary>
public static class Provinces
{
    public static readonly IReadOnlyList<string> All =
    [
        "Hà Nội", "TP. Hồ Chí Minh", "Hải Phòng", "Đà Nẵng", "Cần Thơ", "Huế",
        "An Giang", "Bắc Ninh", "Cà Mau", "Cao Bằng", "Đắk Lắk", "Điện Biên",
        "Đồng Nai", "Đồng Tháp", "Gia Lai", "Hà Tĩnh", "Hưng Yên", "Khánh Hòa",
        "Lai Châu", "Lâm Đồng", "Lạng Sơn", "Lào Cai", "Nghệ An", "Ninh Bình",
        "Phú Thọ", "Quảng Ngãi", "Quảng Ninh", "Quảng Trị", "Sơn La", "Tây Ninh",
        "Thái Nguyên", "Thanh Hóa", "Tuyên Quang", "Vĩnh Long",
    ];

    private static readonly HashSet<string> Set = new(All, StringComparer.Ordinal);

    public static bool IsValid(string? value) =>
        !string.IsNullOrWhiteSpace(value) && Set.Contains(Normalize(value));

    /// <summary>Chuẩn hoá Unicode (NFC) để "Hà Nội" dạng tổ hợp vẫn khớp.</summary>
    public static string Normalize(string value) => value.Trim().Normalize(NormalizationForm.FormC);
}
