using VinFast.Domain.Entities;
using VinFast.Domain.Enums;

namespace VinFast.Infrastructure.Persistence.Seed;

/// <summary>
/// Dữ liệu seed (giá tham khảo, dữ liệu minh hoạ) – khớp bảng trong docs/api-contract.md.
/// Id cố định để HasData sinh migration ổn định.
/// </summary>
public static class SeedData
{
    public const string ModelUrl = "/models/vf-concept.glb";
    public const string BodyMaterial = "Paint 1";
    public const string AccentMaterial = "Paint 2";

    public static readonly IReadOnlyList<Car> Cars;
    public static readonly IReadOnlyList<CarVersion> Versions;
    public static readonly IReadOnlyList<CarColor> Colors;
    public static readonly IReadOnlyList<CarSpec> Specs;
    public static readonly IReadOnlyList<CarImage> Images;

    private static readonly string[] SpecLabels =
    [
        "Kích thước|Dài x Rộng x Cao (mm)",
        "Kích thước|Chiều dài cơ sở (mm)",
        "Kích thước|Khoảng sáng gầm (mm)",
        "Kích thước|Dung tích khoang hành lý",
        "Pin & Sạc|Dung lượng pin khả dụng",
        "Pin & Sạc|Loại pin",
        "Pin & Sạc|Sạc nhanh DC (10–70%)",
        "Pin & Sạc|Công suất sạc AC tối đa",
        "Vận hành|Hệ dẫn động",
        "Vận hành|Công suất tối đa",
        "Vận hành|Mô-men xoắn cực đại",
        "Vận hành|Tốc độ tối đa",
        "An toàn & Tiện nghi|Số túi khí",
        "An toàn & Tiện nghi|Hỗ trợ lái nâng cao (ADAS)",
        "An toàn & Tiện nghi|Màn hình trung tâm",
        "An toàn & Tiện nghi|Kết nối & trợ lý ảo",
    ];

    private static readonly (string File, ImageKind Kind, string Alt)[] Gallery =
    [
        ("exterior-front.webp", ImageKind.Exterior, "góc trước"),
        ("exterior-side.webp", ImageKind.Exterior, "góc nghiêng thân xe"),
        ("exterior-rear.webp", ImageKind.Exterior, "góc sau"),
        ("interior.webp", ImageKind.Interior, "khoang nội thất"),
        ("detail-wheel.webp", ImageKind.Detail, "chi tiết la-zăng"),
        ("detail-light.webp", ImageKind.Detail, "cụm đèn"),
    ];

    // Màu dùng chung (viết tắt trong contract).
    private static ColorDef TB => new("Trắng Brahminy", "#F2F2EF", null, PaintFinish.Gloss, 0);
    private static ColorDef DJ => new("Đen Jet Black", "#0E0F11", null, PaintFinish.Metallic, 0);
    private static ColorDef XN => new("Xám Neptune", "#5C6168", null, PaintFinish.Metallic, 0);
    private static ColorDef BD => new("Bạc Desat", "#B9BCC0", null, PaintFinish.Metallic, 0);

    static SeedData()
    {
        var defs = BuildDefinitions();
        var cars = new List<Car>();
        var versions = new List<CarVersion>();
        var colors = new List<CarColor>();
        var specs = new List<CarSpec>();
        var images = new List<CarImage>();

        for (var i = 0; i < defs.Length; i++)
        {
            var d = defs[i];
            var carId = i + 1;
            var basePath = $"/images/cars/{d.Slug}";

            cars.Add(new Car
            {
                Id = carId,
                Slug = d.Slug,
                Name = d.Name,
                Type = d.Type,
                Tagline = d.Tagline,
                Description = d.Description,
                Seats = d.Seats,
                DepositAmount = d.Deposit,
                HeroImage = $"{basePath}/hero.webp",
                CardImage = $"{basePath}/card.webp",
                ModelUrl = ModelUrl,
                BodyMaterialName = BodyMaterial,
                AccentMaterialName = AccentMaterial,
                SortOrder = carId,
            });

            for (var v = 0; v < d.Versions.Length; v++)
            {
                var vd = d.Versions[v];
                versions.Add(new CarVersion
                {
                    Id = versions.Count + 1,
                    CarId = carId,
                    Name = vd.Name,
                    Price = vd.Price,
                    BatteryPrice = vd.BatteryPrice,
                    BatteryRentalMonthly = vd.Rental,
                    RangeKm = vd.RangeKm,
                    PowerKw = vd.PowerKw,
                    TorqueNm = vd.TorqueNm,
                    Acceleration = vd.Acceleration,
                    Features = [.. vd.Features],
                    SortOrder = v + 1,
                });
            }

            for (var c = 0; c < d.Colors.Length; c++)
            {
                var cd = d.Colors[c];
                colors.Add(new CarColor
                {
                    Id = colors.Count + 1,
                    CarId = carId,
                    Name = cd.Name,
                    Hex = cd.Hex,
                    AccentHex = cd.AccentHex,
                    Finish = cd.Finish,
                    Surcharge = cd.Surcharge,
                    SortOrder = c + 1,
                });
            }

            if (d.SpecValues.Length != SpecLabels.Length)
            {
                throw new InvalidOperationException($"Seed specs của {d.Slug} phải có {SpecLabels.Length} giá trị.");
            }

            for (var s = 0; s < SpecLabels.Length; s++)
            {
                var parts = SpecLabels[s].Split('|');
                specs.Add(new CarSpec
                {
                    Id = specs.Count + 1,
                    CarId = carId,
                    Group = parts[0],
                    Label = parts[1],
                    Value = d.SpecValues[s],
                    SortOrder = s + 1,
                });
            }

            for (var g = 0; g < Gallery.Length; g++)
            {
                var (file, kind, alt) = Gallery[g];
                // Ảnh "interior" của Limo Green hiện là ảnh đuôi xe/thân bên (chưa có ảnh nội thất có giấy phép phù hợp).
                if (d.Slug == "limo-green" && kind == ImageKind.Interior)
                {
                    (kind, alt) = (ImageKind.Exterior, "đuôi xe và thân bên");
                }

                images.Add(new CarImage
                {
                    Id = images.Count + 1,
                    CarId = carId,
                    Url = $"{basePath}/{file}",
                    Alt = $"{d.Name} – {alt}",
                    Kind = kind,
                    SortOrder = g + 1,
                });
            }
        }

        Cars = cars;
        Versions = versions;
        Colors = colors;
        Specs = specs;
        Images = images;
    }

    private static CarDef[] BuildDefinitions() =>
    [
        new(
            "vf-3", "VinFast VF 3", CarType.Mini, 4, 15_000_000, "Mini eSUV cá tính cho phố thị",
            "VF 3 là mẫu mini eSUV 4 chỗ nhỏ gọn, dễ xoay trở trong phố đông. Thiết kế vuông vức cá tính, " +
            "gầm cao 191 mm, tầm hoạt động hơn 200 km mỗi lần sạc – người bạn đồng hành lý tưởng cho nhu cầu đi lại hằng ngày.",
            [
                new("Tiêu chuẩn", 240_000_000, 62_000_000, 900_000, 210, 32, 110, 14.0,
                    ["Màn hình giải trí 10 inch", "Kết nối Bluetooth & USB", "Camera lùi", "Mâm 16 inch", "Điều hòa chỉnh cơ"]),
                new("Plus", 269_000_000, 62_000_000, 900_000, 215, 32, 110, 13.5,
                    ["Mâm hợp kim 16 inch", "Apple CarPlay & Android Auto", "Camera & cảm biến lùi", "Điều hòa tự động", "Ghế bọc da tổng hợp"]),
            ],
            [
                new("Vàng Summer", "#F2C230", null, PaintFinish.Gloss, 0),
                new("Hồng Rose", "#E8A3B5", null, PaintFinish.Gloss, 0),
                new("Xanh Sky", "#8EC9E8", null, PaintFinish.Gloss, 0),
                TB,
                new("Đỏ Crimson", "#B3172A", null, PaintFinish.Gloss, 0),
                new("Xanh VinFast", "#1464F4", "#F2F2EF", PaintFinish.Gloss, 8_000_000),
            ],
            [
                "3.190 x 1.679 x 1.622", "2.075", "191", "285 L (gập hàng ghế sau)",
                "18,64 kWh", "LFP", "36 phút", "3,3 kW",
                "Cầu sau (RWD)", "32 kW (43 mã lực)", "110 Nm", "100 km/h",
                "1", "Camera lùi, cảm biến lùi", "10 inch", "Kết nối điện thoại qua Bluetooth/USB",
            ]),
        new(
            "vf-5", "VinFast VF 5", CarType.SUV, 5, 20_000_000, "SUV điện hạng A trẻ trung, linh hoạt",
            "VF 5 mang phong cách trẻ trung với ngôn ngữ thiết kế chữ V đặc trưng, khoang cabin 5 chỗ thoáng đãng " +
            "và trang bị an toàn 6 túi khí. Lựa chọn thông minh cho người lần đầu sở hữu xe điện.",
            [
                new("Tiêu chuẩn", 458_000_000, 90_000_000, 1_600_000, 326, 100, 135, 10.9,
                    ["Màn hình cảm ứng 8 inch", "6 túi khí", "Cân bằng điện tử ESC", "Mâm hợp kim 17 inch", "Apple CarPlay & Android Auto"]),
                new("Plus", 499_000_000, 90_000_000, 1_600_000, 326, 100, 135, 10.9,
                    ["Mâm hợp kim 17 inch hai tông", "Cảnh báo điểm mù", "Camera 360 độ", "Trợ lý ảo tiếng Việt", "Ghế bọc da tổng hợp"]),
            ],
            [
                TB, DJ, XN, BD,
                new("Xanh Urban Mint", "#8FD3C1", null, PaintFinish.Gloss, 8_000_000),
                new("Vàng Summer", "#F2C230", "#0E0F11", PaintFinish.Gloss, 12_000_000),
            ],
            [
                "3.967 x 1.723 x 1.578", "2.514", "182", "260 L",
                "37,23 kWh", "LFP", "30 phút", "7,4 kW",
                "Cầu trước (FWD)", "100 kW (134 mã lực)", "135 Nm", "130 km/h",
                "6", "Cảnh báo điểm mù, cảnh báo phương tiện cắt ngang", "8 inch", "Trợ lý ảo tiếng Việt, VinFast Connect",
            ]),
        new(
            "vf-6", "VinFast VF 6", CarType.SUV, 5, 30_000_000, "SUV điện hạng B thông minh, rộng rãi",
            "VF 6 do Torino Design chấp bút, sở hữu trục cơ sở 2.730 mm hàng đầu phân khúc, tầm hoạt động tới 480 km " +
            "cùng gói hỗ trợ lái ADAS cấp độ 2 – cân bằng hoàn hảo giữa đô thị và những chuyến đi xa.",
            [
                new("Eco", 675_000_000, 120_000_000, 2_300_000, 480, 130, 250, 9.0,
                    ["Màn hình 12,9 inch", "Phanh khẩn cấp tự động, hỗ trợ giữ làn", "8 túi khí", "Mâm 17 inch", "VinFast Connect"]),
                new("Plus", 745_000_000, 120_000_000, 2_300_000, 460, 150, 310, 8.9,
                    ["Mâm 19 inch", "Cửa sổ trời toàn cảnh", "Hiển thị kính lái HUD", "Ghế lái chỉnh điện", "Camera 360 độ", "ADAS cấp độ 2 đầy đủ"]),
            ],
            [
                TB, DJ, XN,
                new("Xanh Deep Ocean", "#1C3557", null, PaintFinish.Metallic, 12_000_000),
                new("Đỏ Crimson", "#9E1B24", null, PaintFinish.Metallic, 12_000_000),
                new("Bạc Desat", "#B9BCC0", "#0E0F11", PaintFinish.Metallic, 15_000_000),
            ],
            [
                "4.238 x 1.820 x 1.594", "2.730", "170", "423 L",
                "59,6 kWh", "LFP", "25 phút", "7,4 kW",
                "Cầu trước (FWD)", "130 – 150 kW", "250 – 310 Nm", "160 km/h",
                "8", "ADAS cấp độ 2: ga tự động thích ứng, giữ làn, phanh khẩn cấp", "12,9 inch", "Trợ lý ảo ViVi, cập nhật phần mềm từ xa (FOTA)",
            ]),
        new(
            "vf-7", "VinFast VF 7", CarType.SUV, 5, 30_000_000, "SUV hạng C thiết kế vũ trụ, cảm hứng thể thao",
            "VF 7 gây ấn tượng với thiết kế lấy cảm hứng vũ trụ, đường mui dốc thể thao và buồng lái hướng về người lái. " +
            "Phiên bản Plus dẫn động hai cầu 260 kW, tăng tốc 0–100 km/h chỉ 5,8 giây.",
            [
                new("Eco", 799_000_000, 150_000_000, 2_700_000, 450, 130, 250, 9.5,
                    ["Dẫn động cầu trước", "Mâm 19 inch", "Màn hình 12,9 inch", "ADAS cấp độ 2", "Ghế bọc da tổng hợp"]),
                new("Plus", 949_000_000, 150_000_000, 2_700_000, 431, 260, 500, 5.8,
                    ["Dẫn động 2 cầu AWD", "Mâm 20 inch", "Cửa sổ trời toàn cảnh", "Hiển thị kính lái HUD", "Âm thanh 8 loa", "Sạc điện thoại không dây"]),
            ],
            [
                TB, DJ,
                new("Xám Zenith", "#3D4147", null, PaintFinish.Metallic, 0),
                new("Xanh VinFast", "#1464F4", null, PaintFinish.Metallic, 12_000_000),
                new("Đỏ Crimson", "#9E1B24", null, PaintFinish.Metallic, 12_000_000),
                new("Xám Satin Nhám", "#4A4D52", null, PaintFinish.Matte, 20_000_000),
            ],
            [
                "4.545 x 1.890 x 1.635", "2.840", "190", "537 L",
                "59,6 kWh (Eco) / 70,8 kWh (Plus)", "LFP", "24 phút", "11 kW",
                "Eco: cầu trước (FWD) · Plus: 2 cầu (AWD)", "130 – 260 kW", "250 – 500 Nm", "180 km/h",
                "8", "ADAS cấp độ 2 với 19 tính năng hỗ trợ lái", "12,9 inch + HUD", "Trợ lý ảo ViVi, FOTA",
            ]),
        new(
            "vf-8", "VinFast VF 8", CarType.SUV, 5, 50_000_000, "SUV hạng D sang trọng, công nghệ dẫn đầu",
            "VF 8 là SUV điện hạng D với hệ dẫn động hai mô-tơ, 11 túi khí và hơn 30 tính năng hỗ trợ lái thông minh. " +
            "Nội thất tối giản, màn hình 15,6 inch và hiển thị kính lái mang lại trải nghiệm công nghệ đẳng cấp.",
            [
                new("Eco", 1_019_000_000, 200_000_000, 3_400_000, 471, 260, 500, 5.9,
                    ["Dẫn động AWD 2 mô-tơ", "Màn hình 15,6 inch", "11 túi khí", "ADAS cấp độ 2", "Mâm 19 inch"]),
                new("Plus", 1_199_000_000, 200_000_000, 3_400_000, 457, 300, 620, 5.5,
                    ["Mâm 20 inch", "Ghế da chỉnh điện, sưởi & làm mát", "Cửa sổ trời toàn cảnh", "Hiển thị kính lái HUD", "Âm thanh 11 loa", "Hỗ trợ đỗ xe tự động"]),
            ],
            [
                TB, DJ, XN, BD,
                new("Xanh Deep Ocean", "#1C3557", null, PaintFinish.Metallic, 12_000_000),
                new("Đỏ Crimson", "#9E1B24", null, PaintFinish.Metallic, 12_000_000),
            ],
            [
                "4.750 x 1.934 x 1.667", "2.950", "175", "376 L",
                "87,7 kWh", "NMC", "31 phút", "11 kW",
                "2 cầu (AWD), 2 mô-tơ", "260 – 300 kW", "500 – 620 Nm", "200 km/h",
                "11", "ADAS cấp độ 2 với hơn 30 tính năng", "15,6 inch + HUD", "Trợ lý ảo ViVi, FOTA, điều khiển từ xa qua ứng dụng",
            ]),
        new(
            "vf-9", "VinFast VF 9", CarType.SUV, 7, 50_000_000, "SUV hạng E đầu bảng, 7 chỗ đẳng cấp",
            "VF 9 là SUV điện full-size 7 chỗ với chiều dài hơn 5,1 m, pin 123 kWh cho tầm hoạt động tới 626 km. " +
            "Ba hàng ghế rộng rãi, tiện nghi thương gia – lựa chọn hàng đầu cho gia đình và doanh nhân.",
            [
                new("Eco", 1_499_000_000, 300_000_000, 4_900_000, 626, 300, 620, 6.5,
                    ["7 chỗ, hàng ghế 2 dạng băng", "Màn hình 15,6 inch", "11 túi khí", "ADAS cấp độ 2", "Mâm 20 inch"]),
                new("Plus", 1_699_000_000, 300_000_000, 4_900_000, 602, 300, 620, 6.5,
                    ["Ghế cơ trưởng hàng 2 có massage", "Mâm 21 inch", "Cửa sổ trời toàn cảnh", "Âm thanh 13 loa", "Màn hình giải trí hàng sau", "Ghế sưởi & làm mát"]),
            ],
            [
                TB, DJ, XN,
                new("Xanh Deep Ocean", "#1C3557", null, PaintFinish.Metallic, 15_000_000),
                new("Nâu Đồng", "#6B4A3A", null, PaintFinish.Metallic, 15_000_000),
                new("Bạc Desat", "#B9BCC0", "#0E0F11", PaintFinish.Metallic, 20_000_000),
            ],
            [
                "5.118 x 2.254 x 1.696", "3.150", "183", "212 L (sau hàng ghế 3)",
                "123 kWh", "NMC", "35 phút", "11 kW",
                "2 cầu (AWD), 2 mô-tơ", "300 kW (402 mã lực)", "620 Nm", "200 km/h",
                "11", "ADAS cấp độ 2, hỗ trợ lái trên cao tốc", "15,6 inch + HUD", "Trợ lý ảo ViVi, FOTA, kết nối 4G",
            ]),
        new(
            "limo-green", "VinFast Limo Green", CarType.MPV, 7, 30_000_000, "MPV điện 7 chỗ cho gia đình và dịch vụ",
            "Limo Green là MPV điện 7 chỗ với khoang cabin cao, ba hàng ghế linh hoạt và chi phí vận hành thấp. " +
            "Tầm hoạt động 450 km phù hợp cả nhu cầu gia đình lẫn kinh doanh dịch vụ vận tải.",
            [
                new("Tiêu chuẩn", 749_000_000, 140_000_000, 2_500_000, 450, 150, 280, 10.0,
                    ["7 chỗ ngồi", "Màn hình 10,1 inch", "6 túi khí", "Camera lùi", "Điều hòa 2 dàn lạnh"]),
                new("Plus", 799_000_000, 140_000_000, 2_500_000, 450, 150, 280, 10.0,
                    ["Camera 360 độ", "Ghế bọc da", "Cửa gió điều hòa hàng 2 & 3", "Apple CarPlay & Android Auto", "Cảnh báo điểm mù"]),
            ],
            [
                new("Xanh Green Mint", "#5FBFA0", null, PaintFinish.Gloss, 0),
                TB, XN, DJ, BD,
                new("Xanh VinFast", "#1464F4", null, PaintFinish.Metallic, 8_000_000),
            ],
            [
                "4.740 x 1.872 x 1.734", "2.840", "180", "300 L (sau hàng ghế 3)",
                "60,13 kWh", "LFP", "30 phút", "11 kW",
                "Cầu trước (FWD)", "150 kW (201 mã lực)", "280 Nm", "160 km/h",
                "6", "Cảnh báo va chạm phía trước, hỗ trợ giữ làn", "10,1 inch", "Trợ lý ảo ViVi, VinFast Connect",
            ]),
    ];

    private sealed record CarDef(
        string Slug,
        string Name,
        CarType Type,
        int Seats,
        long Deposit,
        string Tagline,
        string Description,
        VersionDef[] Versions,
        ColorDef[] Colors,
        string[] SpecValues);

    private sealed record VersionDef(
        string Name,
        long Price,
        long BatteryPrice,
        long Rental,
        int RangeKm,
        int PowerKw,
        int TorqueNm,
        double Acceleration,
        string[] Features);

    private sealed record ColorDef(string Name, string Hex, string? AccentHex, PaintFinish Finish, long Surcharge);
}
