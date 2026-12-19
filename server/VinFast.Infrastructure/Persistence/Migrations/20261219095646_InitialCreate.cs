using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace VinFast.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Cars",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Slug = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Tagline = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    Seats = table.Column<int>(type: "integer", nullable: false),
                    DepositAmount = table.Column<long>(type: "bigint", nullable: false),
                    HeroImage = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    CardImage = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    ModelUrl = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    BodyMaterialName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    AccentMaterialName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Cars", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "CarColors",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CarId = table.Column<int>(type: "integer", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Hex = table.Column<string>(type: "character varying(7)", maxLength: 7, nullable: false),
                    AccentHex = table.Column<string>(type: "character varying(7)", maxLength: 7, nullable: true),
                    Finish = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Surcharge = table.Column<long>(type: "bigint", nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CarColors", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CarColors_Cars_CarId",
                        column: x => x.CarId,
                        principalTable: "Cars",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CarImages",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CarId = table.Column<int>(type: "integer", nullable: false),
                    Url = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    Alt = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Kind = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CarImages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CarImages_Cars_CarId",
                        column: x => x.CarId,
                        principalTable: "Cars",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CarSpecs",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CarId = table.Column<int>(type: "integer", nullable: false),
                    Group = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Label = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Value = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CarSpecs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CarSpecs_Cars_CarId",
                        column: x => x.CarId,
                        principalTable: "Cars",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CarVersions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CarId = table.Column<int>(type: "integer", nullable: false),
                    Name = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Price = table.Column<long>(type: "bigint", nullable: false),
                    BatteryPrice = table.Column<long>(type: "bigint", nullable: false),
                    BatteryRentalMonthly = table.Column<long>(type: "bigint", nullable: false),
                    RangeKm = table.Column<int>(type: "integer", nullable: false),
                    PowerKw = table.Column<int>(type: "integer", nullable: false),
                    TorqueNm = table.Column<int>(type: "integer", nullable: false),
                    Acceleration = table.Column<double>(type: "double precision", nullable: false),
                    Features = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CarVersions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CarVersions_Cars_CarId",
                        column: x => x.CarId,
                        principalTable: "Cars",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Registrations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Code = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    FullName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Phone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Email = table.Column<string>(type: "character varying(254)", maxLength: 254, nullable: false),
                    Province = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    CarId = table.Column<int>(type: "integer", nullable: false),
                    VersionId = table.Column<int>(type: "integer", nullable: true),
                    ColorId = table.Column<int>(type: "integer", nullable: true),
                    BatteryOption = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    BasePrice = table.Column<long>(type: "bigint", nullable: true),
                    ColorSurcharge = table.Column<long>(type: "bigint", nullable: true),
                    BatteryPrice = table.Column<long>(type: "bigint", nullable: true),
                    Total = table.Column<long>(type: "bigint", nullable: true),
                    MonthlyBatteryFee = table.Column<long>(type: "bigint", nullable: true),
                    DepositAmount = table.Column<long>(type: "bigint", nullable: true),
                    PreferredDate = table.Column<DateOnly>(type: "date", nullable: false),
                    Note = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    IdempotencyKey = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Registrations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Registrations_CarColors_ColorId",
                        column: x => x.ColorId,
                        principalTable: "CarColors",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Registrations_CarVersions_VersionId",
                        column: x => x.VersionId,
                        principalTable: "CarVersions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Registrations_Cars_CarId",
                        column: x => x.CarId,
                        principalTable: "Cars",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.InsertData(
                table: "Cars",
                columns: new[] { "Id", "AccentMaterialName", "BodyMaterialName", "CardImage", "DepositAmount", "Description", "HeroImage", "ModelUrl", "Name", "Seats", "Slug", "SortOrder", "Tagline", "Type" },
                values: new object[,]
                {
                    { 1, "Paint 2", "Paint 1", "/images/cars/vf-3/card.webp", 15000000L, "VF 3 là mẫu mini eSUV 4 chỗ nhỏ gọn, dễ xoay trở trong phố đông. Thiết kế vuông vức cá tính, gầm cao 191 mm, tầm hoạt động hơn 200 km mỗi lần sạc – người bạn đồng hành lý tưởng cho nhu cầu đi lại hằng ngày.", "/images/cars/vf-3/hero.webp", "/models/vf-concept.glb", "VinFast VF 3", 4, "vf-3", 1, "Mini eSUV cá tính cho phố thị", "Mini" },
                    { 2, "Paint 2", "Paint 1", "/images/cars/vf-5/card.webp", 20000000L, "VF 5 mang phong cách trẻ trung với ngôn ngữ thiết kế chữ V đặc trưng, khoang cabin 5 chỗ thoáng đãng và trang bị an toàn 6 túi khí. Lựa chọn thông minh cho người lần đầu sở hữu xe điện.", "/images/cars/vf-5/hero.webp", "/models/vf-concept.glb", "VinFast VF 5", 5, "vf-5", 2, "SUV điện hạng A trẻ trung, linh hoạt", "SUV" },
                    { 3, "Paint 2", "Paint 1", "/images/cars/vf-6/card.webp", 30000000L, "VF 6 do Torino Design chấp bút, sở hữu trục cơ sở 2.730 mm hàng đầu phân khúc, tầm hoạt động tới 480 km cùng gói hỗ trợ lái ADAS cấp độ 2 – cân bằng hoàn hảo giữa đô thị và những chuyến đi xa.", "/images/cars/vf-6/hero.webp", "/models/vf-concept.glb", "VinFast VF 6", 5, "vf-6", 3, "SUV điện hạng B thông minh, rộng rãi", "SUV" },
                    { 4, "Paint 2", "Paint 1", "/images/cars/vf-7/card.webp", 30000000L, "VF 7 gây ấn tượng với thiết kế lấy cảm hứng vũ trụ, đường mui dốc thể thao và buồng lái hướng về người lái. Phiên bản Plus dẫn động hai cầu 260 kW, tăng tốc 0–100 km/h chỉ 5,8 giây.", "/images/cars/vf-7/hero.webp", "/models/vf-concept.glb", "VinFast VF 7", 5, "vf-7", 4, "SUV hạng C thiết kế vũ trụ, cảm hứng thể thao", "SUV" },
                    { 5, "Paint 2", "Paint 1", "/images/cars/vf-8/card.webp", 50000000L, "VF 8 là SUV điện hạng D với hệ dẫn động hai mô-tơ, 11 túi khí và hơn 30 tính năng hỗ trợ lái thông minh. Nội thất tối giản, màn hình 15,6 inch và hiển thị kính lái mang lại trải nghiệm công nghệ đẳng cấp.", "/images/cars/vf-8/hero.webp", "/models/vf-concept.glb", "VinFast VF 8", 5, "vf-8", 5, "SUV hạng D sang trọng, công nghệ dẫn đầu", "SUV" },
                    { 6, "Paint 2", "Paint 1", "/images/cars/vf-9/card.webp", 50000000L, "VF 9 là SUV điện full-size 7 chỗ với chiều dài hơn 5,1 m, pin 123 kWh cho tầm hoạt động tới 626 km. Ba hàng ghế rộng rãi, tiện nghi thương gia – lựa chọn hàng đầu cho gia đình và doanh nhân.", "/images/cars/vf-9/hero.webp", "/models/vf-concept.glb", "VinFast VF 9", 7, "vf-9", 6, "SUV hạng E đầu bảng, 7 chỗ đẳng cấp", "SUV" },
                    { 7, "Paint 2", "Paint 1", "/images/cars/limo-green/card.webp", 30000000L, "Limo Green là MPV điện 7 chỗ với khoang cabin cao, ba hàng ghế linh hoạt và chi phí vận hành thấp. Tầm hoạt động 450 km phù hợp cả nhu cầu gia đình lẫn kinh doanh dịch vụ vận tải.", "/images/cars/limo-green/hero.webp", "/models/vf-concept.glb", "VinFast Limo Green", 7, "limo-green", 7, "MPV điện 7 chỗ cho gia đình và dịch vụ", "MPV" }
                });

            migrationBuilder.InsertData(
                table: "CarColors",
                columns: new[] { "Id", "AccentHex", "CarId", "Finish", "Hex", "Name", "SortOrder", "Surcharge" },
                values: new object[,]
                {
                    { 1, null, 1, "Gloss", "#F2C230", "Vàng Summer", 1, 0L },
                    { 2, null, 1, "Gloss", "#E8A3B5", "Hồng Rose", 2, 0L },
                    { 3, null, 1, "Gloss", "#8EC9E8", "Xanh Sky", 3, 0L },
                    { 4, null, 1, "Gloss", "#F2F2EF", "Trắng Brahminy", 4, 0L },
                    { 5, null, 1, "Gloss", "#B3172A", "Đỏ Crimson", 5, 0L },
                    { 6, "#F2F2EF", 1, "Gloss", "#1464F4", "Xanh VinFast", 6, 8000000L },
                    { 7, null, 2, "Gloss", "#F2F2EF", "Trắng Brahminy", 1, 0L },
                    { 8, null, 2, "Metallic", "#0E0F11", "Đen Jet Black", 2, 0L },
                    { 9, null, 2, "Metallic", "#5C6168", "Xám Neptune", 3, 0L },
                    { 10, null, 2, "Metallic", "#B9BCC0", "Bạc Desat", 4, 0L },
                    { 11, null, 2, "Gloss", "#8FD3C1", "Xanh Urban Mint", 5, 8000000L },
                    { 12, "#0E0F11", 2, "Gloss", "#F2C230", "Vàng Summer", 6, 12000000L },
                    { 13, null, 3, "Gloss", "#F2F2EF", "Trắng Brahminy", 1, 0L },
                    { 14, null, 3, "Metallic", "#0E0F11", "Đen Jet Black", 2, 0L },
                    { 15, null, 3, "Metallic", "#5C6168", "Xám Neptune", 3, 0L },
                    { 16, null, 3, "Metallic", "#1C3557", "Xanh Deep Ocean", 4, 12000000L },
                    { 17, null, 3, "Metallic", "#9E1B24", "Đỏ Crimson", 5, 12000000L },
                    { 18, "#0E0F11", 3, "Metallic", "#B9BCC0", "Bạc Desat", 6, 15000000L },
                    { 19, null, 4, "Gloss", "#F2F2EF", "Trắng Brahminy", 1, 0L },
                    { 20, null, 4, "Metallic", "#0E0F11", "Đen Jet Black", 2, 0L },
                    { 21, null, 4, "Metallic", "#3D4147", "Xám Zenith", 3, 0L },
                    { 22, null, 4, "Metallic", "#1464F4", "Xanh VinFast", 4, 12000000L },
                    { 23, null, 4, "Metallic", "#9E1B24", "Đỏ Crimson", 5, 12000000L },
                    { 24, null, 4, "Matte", "#4A4D52", "Xám Satin Nhám", 6, 20000000L },
                    { 25, null, 5, "Gloss", "#F2F2EF", "Trắng Brahminy", 1, 0L },
                    { 26, null, 5, "Metallic", "#0E0F11", "Đen Jet Black", 2, 0L },
                    { 27, null, 5, "Metallic", "#5C6168", "Xám Neptune", 3, 0L },
                    { 28, null, 5, "Metallic", "#B9BCC0", "Bạc Desat", 4, 0L },
                    { 29, null, 5, "Metallic", "#1C3557", "Xanh Deep Ocean", 5, 12000000L },
                    { 30, null, 5, "Metallic", "#9E1B24", "Đỏ Crimson", 6, 12000000L },
                    { 31, null, 6, "Gloss", "#F2F2EF", "Trắng Brahminy", 1, 0L },
                    { 32, null, 6, "Metallic", "#0E0F11", "Đen Jet Black", 2, 0L },
                    { 33, null, 6, "Metallic", "#5C6168", "Xám Neptune", 3, 0L },
                    { 34, null, 6, "Metallic", "#1C3557", "Xanh Deep Ocean", 4, 15000000L },
                    { 35, null, 6, "Metallic", "#6B4A3A", "Nâu Đồng", 5, 15000000L },
                    { 36, "#0E0F11", 6, "Metallic", "#B9BCC0", "Bạc Desat", 6, 20000000L },
                    { 37, null, 7, "Gloss", "#5FBFA0", "Xanh Green Mint", 1, 0L },
                    { 38, null, 7, "Gloss", "#F2F2EF", "Trắng Brahminy", 2, 0L },
                    { 39, null, 7, "Metallic", "#5C6168", "Xám Neptune", 3, 0L },
                    { 40, null, 7, "Metallic", "#0E0F11", "Đen Jet Black", 4, 0L },
                    { 41, null, 7, "Metallic", "#B9BCC0", "Bạc Desat", 5, 0L },
                    { 42, null, 7, "Metallic", "#1464F4", "Xanh VinFast", 6, 8000000L }
                });

            migrationBuilder.InsertData(
                table: "CarImages",
                columns: new[] { "Id", "Alt", "CarId", "Kind", "SortOrder", "Url" },
                values: new object[,]
                {
                    { 1, "VinFast VF 3 – góc trước", 1, "Exterior", 1, "/images/cars/vf-3/exterior-front.webp" },
                    { 2, "VinFast VF 3 – góc nghiêng thân xe", 1, "Exterior", 2, "/images/cars/vf-3/exterior-side.webp" },
                    { 3, "VinFast VF 3 – góc sau", 1, "Exterior", 3, "/images/cars/vf-3/exterior-rear.webp" },
                    { 4, "VinFast VF 3 – khoang nội thất", 1, "Interior", 4, "/images/cars/vf-3/interior.webp" },
                    { 5, "VinFast VF 3 – chi tiết la-zăng", 1, "Detail", 5, "/images/cars/vf-3/detail-wheel.webp" },
                    { 6, "VinFast VF 3 – cụm đèn", 1, "Detail", 6, "/images/cars/vf-3/detail-light.webp" },
                    { 7, "VinFast VF 5 – góc trước", 2, "Exterior", 1, "/images/cars/vf-5/exterior-front.webp" },
                    { 8, "VinFast VF 5 – góc nghiêng thân xe", 2, "Exterior", 2, "/images/cars/vf-5/exterior-side.webp" },
                    { 9, "VinFast VF 5 – góc sau", 2, "Exterior", 3, "/images/cars/vf-5/exterior-rear.webp" },
                    { 10, "VinFast VF 5 – khoang nội thất", 2, "Interior", 4, "/images/cars/vf-5/interior.webp" },
                    { 11, "VinFast VF 5 – chi tiết la-zăng", 2, "Detail", 5, "/images/cars/vf-5/detail-wheel.webp" },
                    { 12, "VinFast VF 5 – cụm đèn", 2, "Detail", 6, "/images/cars/vf-5/detail-light.webp" },
                    { 13, "VinFast VF 6 – góc trước", 3, "Exterior", 1, "/images/cars/vf-6/exterior-front.webp" },
                    { 14, "VinFast VF 6 – góc nghiêng thân xe", 3, "Exterior", 2, "/images/cars/vf-6/exterior-side.webp" },
                    { 15, "VinFast VF 6 – góc sau", 3, "Exterior", 3, "/images/cars/vf-6/exterior-rear.webp" },
                    { 16, "VinFast VF 6 – khoang nội thất", 3, "Interior", 4, "/images/cars/vf-6/interior.webp" },
                    { 17, "VinFast VF 6 – chi tiết la-zăng", 3, "Detail", 5, "/images/cars/vf-6/detail-wheel.webp" },
                    { 18, "VinFast VF 6 – cụm đèn", 3, "Detail", 6, "/images/cars/vf-6/detail-light.webp" },
                    { 19, "VinFast VF 7 – góc trước", 4, "Exterior", 1, "/images/cars/vf-7/exterior-front.webp" },
                    { 20, "VinFast VF 7 – góc nghiêng thân xe", 4, "Exterior", 2, "/images/cars/vf-7/exterior-side.webp" },
                    { 21, "VinFast VF 7 – góc sau", 4, "Exterior", 3, "/images/cars/vf-7/exterior-rear.webp" },
                    { 22, "VinFast VF 7 – khoang nội thất", 4, "Interior", 4, "/images/cars/vf-7/interior.webp" },
                    { 23, "VinFast VF 7 – chi tiết la-zăng", 4, "Detail", 5, "/images/cars/vf-7/detail-wheel.webp" },
                    { 24, "VinFast VF 7 – cụm đèn", 4, "Detail", 6, "/images/cars/vf-7/detail-light.webp" },
                    { 25, "VinFast VF 8 – góc trước", 5, "Exterior", 1, "/images/cars/vf-8/exterior-front.webp" },
                    { 26, "VinFast VF 8 – góc nghiêng thân xe", 5, "Exterior", 2, "/images/cars/vf-8/exterior-side.webp" },
                    { 27, "VinFast VF 8 – góc sau", 5, "Exterior", 3, "/images/cars/vf-8/exterior-rear.webp" },
                    { 28, "VinFast VF 8 – khoang nội thất", 5, "Interior", 4, "/images/cars/vf-8/interior.webp" },
                    { 29, "VinFast VF 8 – chi tiết la-zăng", 5, "Detail", 5, "/images/cars/vf-8/detail-wheel.webp" },
                    { 30, "VinFast VF 8 – cụm đèn", 5, "Detail", 6, "/images/cars/vf-8/detail-light.webp" },
                    { 31, "VinFast VF 9 – góc trước", 6, "Exterior", 1, "/images/cars/vf-9/exterior-front.webp" },
                    { 32, "VinFast VF 9 – góc nghiêng thân xe", 6, "Exterior", 2, "/images/cars/vf-9/exterior-side.webp" },
                    { 33, "VinFast VF 9 – góc sau", 6, "Exterior", 3, "/images/cars/vf-9/exterior-rear.webp" },
                    { 34, "VinFast VF 9 – khoang nội thất", 6, "Interior", 4, "/images/cars/vf-9/interior.webp" },
                    { 35, "VinFast VF 9 – chi tiết la-zăng", 6, "Detail", 5, "/images/cars/vf-9/detail-wheel.webp" },
                    { 36, "VinFast VF 9 – cụm đèn", 6, "Detail", 6, "/images/cars/vf-9/detail-light.webp" },
                    { 37, "VinFast Limo Green – góc trước", 7, "Exterior", 1, "/images/cars/limo-green/exterior-front.webp" },
                    { 38, "VinFast Limo Green – góc nghiêng thân xe", 7, "Exterior", 2, "/images/cars/limo-green/exterior-side.webp" },
                    { 39, "VinFast Limo Green – góc sau", 7, "Exterior", 3, "/images/cars/limo-green/exterior-rear.webp" },
                    { 40, "VinFast Limo Green – đuôi xe và thân bên", 7, "Exterior", 4, "/images/cars/limo-green/interior.webp" },
                    { 41, "VinFast Limo Green – chi tiết la-zăng", 7, "Detail", 5, "/images/cars/limo-green/detail-wheel.webp" },
                    { 42, "VinFast Limo Green – cụm đèn", 7, "Detail", 6, "/images/cars/limo-green/detail-light.webp" }
                });

            migrationBuilder.InsertData(
                table: "CarSpecs",
                columns: new[] { "Id", "CarId", "Group", "Label", "SortOrder", "Value" },
                values: new object[,]
                {
                    { 1, 1, "Kích thước", "Dài x Rộng x Cao (mm)", 1, "3.190 x 1.679 x 1.622" },
                    { 2, 1, "Kích thước", "Chiều dài cơ sở (mm)", 2, "2.075" },
                    { 3, 1, "Kích thước", "Khoảng sáng gầm (mm)", 3, "191" },
                    { 4, 1, "Kích thước", "Dung tích khoang hành lý", 4, "285 L (gập hàng ghế sau)" },
                    { 5, 1, "Pin & Sạc", "Dung lượng pin khả dụng", 5, "18,64 kWh" },
                    { 6, 1, "Pin & Sạc", "Loại pin", 6, "LFP" },
                    { 7, 1, "Pin & Sạc", "Sạc nhanh DC (10–70%)", 7, "36 phút" },
                    { 8, 1, "Pin & Sạc", "Công suất sạc AC tối đa", 8, "3,3 kW" },
                    { 9, 1, "Vận hành", "Hệ dẫn động", 9, "Cầu sau (RWD)" },
                    { 10, 1, "Vận hành", "Công suất tối đa", 10, "32 kW (43 mã lực)" },
                    { 11, 1, "Vận hành", "Mô-men xoắn cực đại", 11, "110 Nm" },
                    { 12, 1, "Vận hành", "Tốc độ tối đa", 12, "100 km/h" },
                    { 13, 1, "An toàn & Tiện nghi", "Số túi khí", 13, "1" },
                    { 14, 1, "An toàn & Tiện nghi", "Hỗ trợ lái nâng cao (ADAS)", 14, "Camera lùi, cảm biến lùi" },
                    { 15, 1, "An toàn & Tiện nghi", "Màn hình trung tâm", 15, "10 inch" },
                    { 16, 1, "An toàn & Tiện nghi", "Kết nối & trợ lý ảo", 16, "Kết nối điện thoại qua Bluetooth/USB" },
                    { 17, 2, "Kích thước", "Dài x Rộng x Cao (mm)", 1, "3.967 x 1.723 x 1.578" },
                    { 18, 2, "Kích thước", "Chiều dài cơ sở (mm)", 2, "2.514" },
                    { 19, 2, "Kích thước", "Khoảng sáng gầm (mm)", 3, "182" },
                    { 20, 2, "Kích thước", "Dung tích khoang hành lý", 4, "260 L" },
                    { 21, 2, "Pin & Sạc", "Dung lượng pin khả dụng", 5, "37,23 kWh" },
                    { 22, 2, "Pin & Sạc", "Loại pin", 6, "LFP" },
                    { 23, 2, "Pin & Sạc", "Sạc nhanh DC (10–70%)", 7, "30 phút" },
                    { 24, 2, "Pin & Sạc", "Công suất sạc AC tối đa", 8, "7,4 kW" },
                    { 25, 2, "Vận hành", "Hệ dẫn động", 9, "Cầu trước (FWD)" },
                    { 26, 2, "Vận hành", "Công suất tối đa", 10, "100 kW (134 mã lực)" },
                    { 27, 2, "Vận hành", "Mô-men xoắn cực đại", 11, "135 Nm" },
                    { 28, 2, "Vận hành", "Tốc độ tối đa", 12, "130 km/h" },
                    { 29, 2, "An toàn & Tiện nghi", "Số túi khí", 13, "6" },
                    { 30, 2, "An toàn & Tiện nghi", "Hỗ trợ lái nâng cao (ADAS)", 14, "Cảnh báo điểm mù, cảnh báo phương tiện cắt ngang" },
                    { 31, 2, "An toàn & Tiện nghi", "Màn hình trung tâm", 15, "8 inch" },
                    { 32, 2, "An toàn & Tiện nghi", "Kết nối & trợ lý ảo", 16, "Trợ lý ảo tiếng Việt, VinFast Connect" },
                    { 33, 3, "Kích thước", "Dài x Rộng x Cao (mm)", 1, "4.238 x 1.820 x 1.594" },
                    { 34, 3, "Kích thước", "Chiều dài cơ sở (mm)", 2, "2.730" },
                    { 35, 3, "Kích thước", "Khoảng sáng gầm (mm)", 3, "170" },
                    { 36, 3, "Kích thước", "Dung tích khoang hành lý", 4, "423 L" },
                    { 37, 3, "Pin & Sạc", "Dung lượng pin khả dụng", 5, "59,6 kWh" },
                    { 38, 3, "Pin & Sạc", "Loại pin", 6, "LFP" },
                    { 39, 3, "Pin & Sạc", "Sạc nhanh DC (10–70%)", 7, "25 phút" },
                    { 40, 3, "Pin & Sạc", "Công suất sạc AC tối đa", 8, "7,4 kW" },
                    { 41, 3, "Vận hành", "Hệ dẫn động", 9, "Cầu trước (FWD)" },
                    { 42, 3, "Vận hành", "Công suất tối đa", 10, "130 – 150 kW" },
                    { 43, 3, "Vận hành", "Mô-men xoắn cực đại", 11, "250 – 310 Nm" },
                    { 44, 3, "Vận hành", "Tốc độ tối đa", 12, "160 km/h" },
                    { 45, 3, "An toàn & Tiện nghi", "Số túi khí", 13, "8" },
                    { 46, 3, "An toàn & Tiện nghi", "Hỗ trợ lái nâng cao (ADAS)", 14, "ADAS cấp độ 2: ga tự động thích ứng, giữ làn, phanh khẩn cấp" },
                    { 47, 3, "An toàn & Tiện nghi", "Màn hình trung tâm", 15, "12,9 inch" },
                    { 48, 3, "An toàn & Tiện nghi", "Kết nối & trợ lý ảo", 16, "Trợ lý ảo ViVi, cập nhật phần mềm từ xa (FOTA)" },
                    { 49, 4, "Kích thước", "Dài x Rộng x Cao (mm)", 1, "4.545 x 1.890 x 1.635" },
                    { 50, 4, "Kích thước", "Chiều dài cơ sở (mm)", 2, "2.840" },
                    { 51, 4, "Kích thước", "Khoảng sáng gầm (mm)", 3, "190" },
                    { 52, 4, "Kích thước", "Dung tích khoang hành lý", 4, "537 L" },
                    { 53, 4, "Pin & Sạc", "Dung lượng pin khả dụng", 5, "59,6 kWh (Eco) / 70,8 kWh (Plus)" },
                    { 54, 4, "Pin & Sạc", "Loại pin", 6, "LFP" },
                    { 55, 4, "Pin & Sạc", "Sạc nhanh DC (10–70%)", 7, "24 phút" },
                    { 56, 4, "Pin & Sạc", "Công suất sạc AC tối đa", 8, "11 kW" },
                    { 57, 4, "Vận hành", "Hệ dẫn động", 9, "Eco: cầu trước (FWD) · Plus: 2 cầu (AWD)" },
                    { 58, 4, "Vận hành", "Công suất tối đa", 10, "130 – 260 kW" },
                    { 59, 4, "Vận hành", "Mô-men xoắn cực đại", 11, "250 – 500 Nm" },
                    { 60, 4, "Vận hành", "Tốc độ tối đa", 12, "180 km/h" },
                    { 61, 4, "An toàn & Tiện nghi", "Số túi khí", 13, "8" },
                    { 62, 4, "An toàn & Tiện nghi", "Hỗ trợ lái nâng cao (ADAS)", 14, "ADAS cấp độ 2 với 19 tính năng hỗ trợ lái" },
                    { 63, 4, "An toàn & Tiện nghi", "Màn hình trung tâm", 15, "12,9 inch + HUD" },
                    { 64, 4, "An toàn & Tiện nghi", "Kết nối & trợ lý ảo", 16, "Trợ lý ảo ViVi, FOTA" },
                    { 65, 5, "Kích thước", "Dài x Rộng x Cao (mm)", 1, "4.750 x 1.934 x 1.667" },
                    { 66, 5, "Kích thước", "Chiều dài cơ sở (mm)", 2, "2.950" },
                    { 67, 5, "Kích thước", "Khoảng sáng gầm (mm)", 3, "175" },
                    { 68, 5, "Kích thước", "Dung tích khoang hành lý", 4, "376 L" },
                    { 69, 5, "Pin & Sạc", "Dung lượng pin khả dụng", 5, "87,7 kWh" },
                    { 70, 5, "Pin & Sạc", "Loại pin", 6, "NMC" },
                    { 71, 5, "Pin & Sạc", "Sạc nhanh DC (10–70%)", 7, "31 phút" },
                    { 72, 5, "Pin & Sạc", "Công suất sạc AC tối đa", 8, "11 kW" },
                    { 73, 5, "Vận hành", "Hệ dẫn động", 9, "2 cầu (AWD), 2 mô-tơ" },
                    { 74, 5, "Vận hành", "Công suất tối đa", 10, "260 – 300 kW" },
                    { 75, 5, "Vận hành", "Mô-men xoắn cực đại", 11, "500 – 620 Nm" },
                    { 76, 5, "Vận hành", "Tốc độ tối đa", 12, "200 km/h" },
                    { 77, 5, "An toàn & Tiện nghi", "Số túi khí", 13, "11" },
                    { 78, 5, "An toàn & Tiện nghi", "Hỗ trợ lái nâng cao (ADAS)", 14, "ADAS cấp độ 2 với hơn 30 tính năng" },
                    { 79, 5, "An toàn & Tiện nghi", "Màn hình trung tâm", 15, "15,6 inch + HUD" },
                    { 80, 5, "An toàn & Tiện nghi", "Kết nối & trợ lý ảo", 16, "Trợ lý ảo ViVi, FOTA, điều khiển từ xa qua ứng dụng" },
                    { 81, 6, "Kích thước", "Dài x Rộng x Cao (mm)", 1, "5.118 x 2.254 x 1.696" },
                    { 82, 6, "Kích thước", "Chiều dài cơ sở (mm)", 2, "3.150" },
                    { 83, 6, "Kích thước", "Khoảng sáng gầm (mm)", 3, "183" },
                    { 84, 6, "Kích thước", "Dung tích khoang hành lý", 4, "212 L (sau hàng ghế 3)" },
                    { 85, 6, "Pin & Sạc", "Dung lượng pin khả dụng", 5, "123 kWh" },
                    { 86, 6, "Pin & Sạc", "Loại pin", 6, "NMC" },
                    { 87, 6, "Pin & Sạc", "Sạc nhanh DC (10–70%)", 7, "35 phút" },
                    { 88, 6, "Pin & Sạc", "Công suất sạc AC tối đa", 8, "11 kW" },
                    { 89, 6, "Vận hành", "Hệ dẫn động", 9, "2 cầu (AWD), 2 mô-tơ" },
                    { 90, 6, "Vận hành", "Công suất tối đa", 10, "300 kW (402 mã lực)" },
                    { 91, 6, "Vận hành", "Mô-men xoắn cực đại", 11, "620 Nm" },
                    { 92, 6, "Vận hành", "Tốc độ tối đa", 12, "200 km/h" },
                    { 93, 6, "An toàn & Tiện nghi", "Số túi khí", 13, "11" },
                    { 94, 6, "An toàn & Tiện nghi", "Hỗ trợ lái nâng cao (ADAS)", 14, "ADAS cấp độ 2, hỗ trợ lái trên cao tốc" },
                    { 95, 6, "An toàn & Tiện nghi", "Màn hình trung tâm", 15, "15,6 inch + HUD" },
                    { 96, 6, "An toàn & Tiện nghi", "Kết nối & trợ lý ảo", 16, "Trợ lý ảo ViVi, FOTA, kết nối 4G" },
                    { 97, 7, "Kích thước", "Dài x Rộng x Cao (mm)", 1, "4.740 x 1.872 x 1.734" },
                    { 98, 7, "Kích thước", "Chiều dài cơ sở (mm)", 2, "2.840" },
                    { 99, 7, "Kích thước", "Khoảng sáng gầm (mm)", 3, "180" },
                    { 100, 7, "Kích thước", "Dung tích khoang hành lý", 4, "300 L (sau hàng ghế 3)" },
                    { 101, 7, "Pin & Sạc", "Dung lượng pin khả dụng", 5, "60,13 kWh" },
                    { 102, 7, "Pin & Sạc", "Loại pin", 6, "LFP" },
                    { 103, 7, "Pin & Sạc", "Sạc nhanh DC (10–70%)", 7, "30 phút" },
                    { 104, 7, "Pin & Sạc", "Công suất sạc AC tối đa", 8, "11 kW" },
                    { 105, 7, "Vận hành", "Hệ dẫn động", 9, "Cầu trước (FWD)" },
                    { 106, 7, "Vận hành", "Công suất tối đa", 10, "150 kW (201 mã lực)" },
                    { 107, 7, "Vận hành", "Mô-men xoắn cực đại", 11, "280 Nm" },
                    { 108, 7, "Vận hành", "Tốc độ tối đa", 12, "160 km/h" },
                    { 109, 7, "An toàn & Tiện nghi", "Số túi khí", 13, "6" },
                    { 110, 7, "An toàn & Tiện nghi", "Hỗ trợ lái nâng cao (ADAS)", 14, "Cảnh báo va chạm phía trước, hỗ trợ giữ làn" },
                    { 111, 7, "An toàn & Tiện nghi", "Màn hình trung tâm", 15, "10,1 inch" },
                    { 112, 7, "An toàn & Tiện nghi", "Kết nối & trợ lý ảo", 16, "Trợ lý ảo ViVi, VinFast Connect" }
                });

            migrationBuilder.InsertData(
                table: "CarVersions",
                columns: new[] { "Id", "Acceleration", "BatteryPrice", "BatteryRentalMonthly", "CarId", "Features", "Name", "PowerKw", "Price", "RangeKm", "SortOrder", "TorqueNm" },
                values: new object[,]
                {
                    { 1, 14.0, 62000000L, 900000L, 1, "Màn hình giải trí 10 inch|Kết nối Bluetooth & USB|Camera lùi|Mâm 16 inch|Điều hòa chỉnh cơ", "Tiêu chuẩn", 32, 240000000L, 210, 1, 110 },
                    { 2, 13.5, 62000000L, 900000L, 1, "Mâm hợp kim 16 inch|Apple CarPlay & Android Auto|Camera & cảm biến lùi|Điều hòa tự động|Ghế bọc da tổng hợp", "Plus", 32, 269000000L, 215, 2, 110 },
                    { 3, 10.9, 90000000L, 1600000L, 2, "Màn hình cảm ứng 8 inch|6 túi khí|Cân bằng điện tử ESC|Mâm hợp kim 17 inch|Apple CarPlay & Android Auto", "Tiêu chuẩn", 100, 458000000L, 326, 1, 135 },
                    { 4, 10.9, 90000000L, 1600000L, 2, "Mâm hợp kim 17 inch hai tông|Cảnh báo điểm mù|Camera 360 độ|Trợ lý ảo tiếng Việt|Ghế bọc da tổng hợp", "Plus", 100, 499000000L, 326, 2, 135 },
                    { 5, 9.0, 120000000L, 2300000L, 3, "Màn hình 12,9 inch|Phanh khẩn cấp tự động, hỗ trợ giữ làn|8 túi khí|Mâm 17 inch|VinFast Connect", "Eco", 130, 675000000L, 480, 1, 250 },
                    { 6, 8.9000000000000004, 120000000L, 2300000L, 3, "Mâm 19 inch|Cửa sổ trời toàn cảnh|Hiển thị kính lái HUD|Ghế lái chỉnh điện|Camera 360 độ|ADAS cấp độ 2 đầy đủ", "Plus", 150, 745000000L, 460, 2, 310 },
                    { 7, 9.5, 150000000L, 2700000L, 4, "Dẫn động cầu trước|Mâm 19 inch|Màn hình 12,9 inch|ADAS cấp độ 2|Ghế bọc da tổng hợp", "Eco", 130, 799000000L, 450, 1, 250 },
                    { 8, 5.7999999999999998, 150000000L, 2700000L, 4, "Dẫn động 2 cầu AWD|Mâm 20 inch|Cửa sổ trời toàn cảnh|Hiển thị kính lái HUD|Âm thanh 8 loa|Sạc điện thoại không dây", "Plus", 260, 949000000L, 431, 2, 500 },
                    { 9, 5.9000000000000004, 200000000L, 3400000L, 5, "Dẫn động AWD 2 mô-tơ|Màn hình 15,6 inch|11 túi khí|ADAS cấp độ 2|Mâm 19 inch", "Eco", 260, 1019000000L, 471, 1, 500 },
                    { 10, 5.5, 200000000L, 3400000L, 5, "Mâm 20 inch|Ghế da chỉnh điện, sưởi & làm mát|Cửa sổ trời toàn cảnh|Hiển thị kính lái HUD|Âm thanh 11 loa|Hỗ trợ đỗ xe tự động", "Plus", 300, 1199000000L, 457, 2, 620 },
                    { 11, 6.5, 300000000L, 4900000L, 6, "7 chỗ, hàng ghế 2 dạng băng|Màn hình 15,6 inch|11 túi khí|ADAS cấp độ 2|Mâm 20 inch", "Eco", 300, 1499000000L, 626, 1, 620 },
                    { 12, 6.5, 300000000L, 4900000L, 6, "Ghế cơ trưởng hàng 2 có massage|Mâm 21 inch|Cửa sổ trời toàn cảnh|Âm thanh 13 loa|Màn hình giải trí hàng sau|Ghế sưởi & làm mát", "Plus", 300, 1699000000L, 602, 2, 620 },
                    { 13, 10.0, 140000000L, 2500000L, 7, "7 chỗ ngồi|Màn hình 10,1 inch|6 túi khí|Camera lùi|Điều hòa 2 dàn lạnh", "Tiêu chuẩn", 150, 749000000L, 450, 1, 280 },
                    { 14, 10.0, 140000000L, 2500000L, 7, "Camera 360 độ|Ghế bọc da|Cửa gió điều hòa hàng 2 & 3|Apple CarPlay & Android Auto|Cảnh báo điểm mù", "Plus", 150, 799000000L, 450, 2, 280 }
                });

            migrationBuilder.CreateIndex(
                name: "IX_CarColors_CarId",
                table: "CarColors",
                column: "CarId");

            migrationBuilder.CreateIndex(
                name: "IX_CarImages_CarId",
                table: "CarImages",
                column: "CarId");

            migrationBuilder.CreateIndex(
                name: "IX_Cars_Slug",
                table: "Cars",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CarSpecs_CarId",
                table: "CarSpecs",
                column: "CarId");

            migrationBuilder.CreateIndex(
                name: "IX_CarVersions_CarId",
                table: "CarVersions",
                column: "CarId");

            migrationBuilder.CreateIndex(
                name: "IX_Registrations_CarId",
                table: "Registrations",
                column: "CarId");

            migrationBuilder.CreateIndex(
                name: "IX_Registrations_Code",
                table: "Registrations",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Registrations_ColorId",
                table: "Registrations",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_Registrations_CreatedAt",
                table: "Registrations",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Registrations_IdempotencyKey",
                table: "Registrations",
                column: "IdempotencyKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Registrations_VersionId",
                table: "Registrations",
                column: "VersionId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CarImages");

            migrationBuilder.DropTable(
                name: "CarSpecs");

            migrationBuilder.DropTable(
                name: "Registrations");

            migrationBuilder.DropTable(
                name: "CarColors");

            migrationBuilder.DropTable(
                name: "CarVersions");

            migrationBuilder.DropTable(
                name: "Cars");
        }
    }
}
