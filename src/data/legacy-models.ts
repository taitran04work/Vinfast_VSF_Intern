/**
 * Mẫu xe VinFast đã ngừng sản xuất, vẫn có trong mega menu Ô tô (nhóm Xe dịch vụ / Động cơ xăng).
 * Không có trong danh mục bán (data/catalog), nên /o-to/[slug] dựng trang giới thiệu tĩnh từ đây.
 * Thông số là số liệu công bố rộng rãi của các mẫu xe này. Dữ liệu thuần, proxy.ts cũng import.
 */
export type Localized = { vi: string; en: string };

export type LegacyModel = {
  slug: string;
  name: string;
  image: string;
  /** Dòng xe ngắn dưới tên, vd. "Hatchback hạng A" */
  segment: Localized;
  description: Localized;
  /** Năm bán: "2019 – 2022" */
  years: string;
  specs: { label: Localized; value: Localized | string }[];
  /** Trang bảo dưỡng phù hợp (ô tô hoặc xe buýt) */
  service: "/hau-mai/dich-vu-bao-duong-oto" | "/hau-mai/dich-vu-bao-duong-ebus";
};

const IMG = "/images/vinfast";
const L = (vi: string, en: string): Localized => ({ vi, en });

const ENGINE = L("Động cơ", "Engine");
const POWER = L("Công suất tối đa", "Max power");
const TORQUE = L("Mô-men xoắn cực đại", "Max torque");
const GEARBOX = L("Hộp số", "Transmission");
const SEATS = L("Số chỗ ngồi", "Seats");
const BODY = L("Kiểu dáng", "Body style");

export const legacyModels: Record<string, LegacyModel> = {
  ebus: {
    slug: "ebus",
    name: "VinFast EBus",
    image: `${IMG}/vinfast-ebus-mau-xam-menu_0.webp`,
    segment: L("Xe buýt điện đô thị", "Electric city bus"),
    description: L(
      "Xe buýt điện thông minh cho giao thông công cộng xanh, không khí thải, vận hành êm.",
      "Smart electric bus for clean public transport: zero emissions, quiet ride.",
    ),
    years: "2021 – 2024",
    specs: [
      { label: L("Chiều dài", "Length"), value: L("8 m · 10 m · 12 m", "8 m · 10 m · 12 m") },
      { label: L("Sức chứa", "Capacity"), value: L("Tới 90 hành khách", "Up to 90 passengers") },
      { label: L("Quãng đường", "Range"), value: L("Tới 260 km/lần sạc", "Up to 260 km/charge") },
      { label: L("Động cơ", "Motor"), value: L("Điện, dẫn động cầu sau", "Electric, RWD") },
      { label: L("Sàn xe", "Floor"), value: L("Sàn thấp, có lối lên xe lăn", "Low floor, ramp") },
    ],
    service: "/hau-mai/dich-vu-bao-duong-ebus",
  },
  fadil: {
    slug: "fadil",
    name: "VinFast Fadil",
    image: `${IMG}/vinfast-fadil-xam-nghieng-menu.webp`,
    segment: L("Hatchback hạng A", "A-segment hatchback"),
    description: L(
      "Mẫu xe đô thị cỡ nhỏ, linh hoạt và an toàn, từng dẫn đầu phân khúc hạng A.",
      "Compact, nimble city car that once led the A-segment in Vietnam.",
    ),
    years: "2019 – 2022",
    specs: [
      { label: ENGINE, value: L("1.4L xăng, 4 xi-lanh", "1.4L petrol, 4-cylinder") },
      { label: POWER, value: "98 hp" },
      { label: TORQUE, value: "128 Nm" },
      { label: GEARBOX, value: L("Vô cấp CVT", "CVT") },
      { label: SEATS, value: "5" },
      { label: BODY, value: L("Hatchback 5 cửa", "5-door hatchback") },
    ],
    service: "/hau-mai/dich-vu-bao-duong-oto",
  },
  "lux-a": {
    slug: "lux-a",
    name: "VinFast Lux A2.0",
    image: `${IMG}/vinfast-luxa-xam-nghieng-menu.webp`,
    segment: L("Sedan hạng E", "E-segment sedan"),
    description: L(
      "Sedan cao cấp với thiết kế Ý, nền tảng kỹ thuật Đức, vận hành mạnh mẽ.",
      "Premium sedan with Italian design and German engineering.",
    ),
    years: "2019 – 2022",
    specs: [
      { label: ENGINE, value: L("2.0L tăng áp, 4 xi-lanh", "2.0L turbo, 4-cylinder") },
      { label: POWER, value: "174 – 228 hp" },
      { label: TORQUE, value: "300 – 350 Nm" },
      { label: GEARBOX, value: L("Tự động 8 cấp", "8-speed automatic") },
      { label: SEATS, value: "5" },
      { label: BODY, value: "Sedan" },
    ],
    service: "/hau-mai/dich-vu-bao-duong-oto",
  },
  "lux-sa": {
    slug: "lux-sa",
    name: "VinFast Lux SA2.0",
    image: `${IMG}/vinfast-luxsa-xam-nghieng-menu.webp`,
    segment: L("SUV 7 chỗ hạng E", "E-segment 7-seat SUV"),
    description: L(
      "SUV cỡ lớn 7 chỗ, rộng rãi, dẫn động cầu sau hoặc 4 bánh.",
      "Full-size 7-seat SUV, spacious, with RWD or AWD.",
    ),
    years: "2019 – 2022",
    specs: [
      { label: ENGINE, value: L("2.0L tăng áp, 4 xi-lanh", "2.0L turbo, 4-cylinder") },
      { label: POWER, value: "228 hp" },
      { label: TORQUE, value: "350 Nm" },
      { label: GEARBOX, value: L("Tự động 8 cấp", "8-speed automatic") },
      { label: SEATS, value: "7" },
      { label: BODY, value: "SUV" },
    ],
    service: "/hau-mai/dich-vu-bao-duong-oto",
  },
  president: {
    slug: "president",
    name: "VinFast President",
    image: `${IMG}/vinfast-president-xam-nghieng-menu.webp`,
    segment: L("SUV hạng sang phiên bản giới hạn", "Limited-edition luxury SUV"),
    description: L(
      "SUV đầu bảng của VinFast, sản xuất giới hạn 500 chiếc với động cơ V8.",
      "VinFast's flagship SUV, limited to 500 units, powered by a V8.",
    ),
    years: "2020 – 2021",
    specs: [
      { label: ENGINE, value: L("6.2L V8 xăng", "6.2L petrol V8") },
      { label: POWER, value: "420 hp" },
      { label: TORQUE, value: "624 Nm" },
      { label: GEARBOX, value: L("Tự động 8 cấp", "8-speed automatic") },
      { label: SEATS, value: "7" },
      { label: BODY, value: L("SUV cỡ lớn", "Full-size SUV") },
    ],
    service: "/hau-mai/dich-vu-bao-duong-oto",
  },
};

export const legacySlugs = Object.keys(legacyModels);

export function isLegacyModel(slug: string): boolean {
  return Object.hasOwn(legacyModels, slug);
}
