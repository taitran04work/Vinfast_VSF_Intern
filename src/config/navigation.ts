/**
 * Dữ liệu menu header (SPEC F-01). Lấy theo mega menu của vinfastauto.com ngày 19/12/2026.
 *
 * Tạm thời là cấu hình tĩnh để làm header (T-04). Khi T-20 có `lib/data.ts`,
 * danh sách xe nên được sinh từ dữ liệu xe chung để không lệch giá / tên.
 * Ảnh thẻ xe lấy theo slug từ src/data (ảnh "-menu" của trang danh sách, thiếu thì ảnh trang chủ);
 * xe chưa có ảnh "-menu" ở đó thì khai báo thẳng bên dưới (tên file theo mega menu site gốc).
 */
import { carGroups, scooterGroups } from "@/data/home";
import { carCatalog } from "@/data/listing";

const slugOf = (href: string) => href.split("/").pop()!;
const imageBySlug = new Map<string, string>([
  ...[...carGroups, ...scooterGroups].flatMap((g) =>
    g.items.map((v) => [slugOf(v.href), v.image] as const),
  ),
  // Ảnh "-menu" là ảnh xe nằm ngang nền trong, hợp với thẻ nhỏ hơn ảnh trang chủ
  ...carCatalog.map((c) => [c.slug, c.image] as const),
  ...Object.entries({
    "minio-green": "/images/vinfast/vinfast-minio-green-mau-hong-menu.webp",
    "nerio-green": "/images/vinfast/vinfast-nerio-green-mau-xam-menu.webp",
    ebus: "/images/vinfast/vinfast-ebus-mau-xam-menu_0.webp",
    fadil: "/images/vinfast/vinfast-fadil-xam-nghieng-menu.webp",
    "lux-a": "/images/vinfast/vinfast-luxa-xam-nghieng-menu.webp",
    "lux-sa": "/images/vinfast/vinfast-luxsa-xam-nghieng-menu.webp",
    president: "/images/vinfast/vinfast-president-xam-nghieng-menu.webp",
  } satisfies Record<string, string>),
]);

export type NavSegment =
  | "miniUrban"
  | "family"
  | "sportPersonal"
  | "urban7"
  | "largeUrban"
  | "executive"
  | "pickup"
  | "miniService"
  | "service"
  | "largeService"
  | "urbanVan"
  | "urbanBus"
  | "smallFamily"
  | "luxuryFamily";

export interface NavCar {
  name: string;
  href: string;
  seats: number;
  segment: NavSegment;
  image?: string;
}

export interface NavScooter {
  name: string;
  href: string;
  /** Giá "Từ ..." (VNĐ) */
  priceFrom: number;
  image?: string;
}

export interface NavTab<T> {
  /** key trong messages: Nav.tabs.<key> */
  key: string;
  items: T[];
}

const car = (name: string, slug: string, seats: number, segment: NavSegment): NavCar => ({
  name,
  href: `/o-to/${slug}`,
  seats,
  segment,
  image: imageBySlug.get(slug),
});

const scooter = (name: string, slug: string, priceFrom: number): NavScooter => ({
  name,
  href: `/xe-may-dien/${slug}`,
  priceFrom,
  image: imageBySlug.get(slug),
});

export const carTabs: NavTab<NavCar>[] = [
  {
    key: "personal",
    items: [
      car("VF 2", "vf-2", 4, "miniUrban"),
      car("VF 3", "vf-3", 4, "miniUrban"),
      car("VF 5", "vf-5", 5, "family"),
      car("VF 5 Mới", "vf-5-moi", 5, "family"),
      car("VF 6", "vf-6", 5, "family"),
      car("VF 6 Mới", "vf-6-moi", 5, "family"),
      car("VF 7", "vf-7", 5, "sportPersonal"),
      car("VF MPV 7", "vf-mpv-7", 7, "urban7"),
      car("VF 8", "vf-8", 5, "largeUrban"),
      car("VF 8 Thế hệ mới", "vf-8-the-he-moi", 5, "largeUrban"),
      car("VF 9", "vf-9", 7, "executive"),
      car("VF Wild", "vf-wild", 5, "pickup"),
    ],
  },
  {
    key: "service",
    items: [
      car("Minio Green", "minio-green", 4, "miniService"),
      car("Herio Green", "herio-green", 5, "service"),
      car("VF 5 Green", "vf-5-green", 5, "service"),
      car("Nerio Green", "nerio-green", 5, "service"),
      car("VF Limo Green", "vf-limo-green", 7, "largeService"),
      car("EC Van", "ec-van", 2, "urbanVan"),
      car("EBus", "ebus", 45, "urbanBus"),
    ],
  },
  {
    key: "ice",
    items: [
      car("VinFast Fadil", "fadil", 5, "smallFamily"),
      car("VinFast Lux A2.0", "lux-a", 5, "family"),
      car("VinFast Lux SA2.0", "lux-sa", 5, "luxuryFamily"),
      car("VinFast President", "president", 5, "executive"),
    ],
  },
];

export const scooterTabs: NavTab<NavScooter>[] = [
  {
    key: "premium",
    items: [
      scooter("Rasad", "rasad", 65_900_000),
      scooter("Sadie", "sadie", 51_900_000),
      scooter("Kinet", "kinet", 34_000_000),
      scooter("Viper", "viper", 29_000_000),
      scooter("Vero X", "vero-x", 34_900_000),
    ],
  },
  {
    key: "mid",
    items: [
      scooter("Kyo", "kyo", 25_000_000),
      scooter("Feliz II", "feliz-ii", 19_000_000),
      scooter("Feliz 2025", "feliz-2025", 23_000_000),
      scooter("Feliz 2027", "feliz-2027", 23_900_000),
    ],
  },
  {
    key: "basic",
    items: [
      scooter("Evo Grand Limited", "evo-grand-limited", 26_900_000),
      scooter("Evo Grand Premia", "evo-grand-premia", 24_900_000),
      scooter("Evo Grand II", "evo-grand-ii", 22_900_000),
      scooter("Evo", "evo", 15_800_000),
      scooter("Evo Grand", "evo-grand", 19_500_000),
      scooter("Amio", "amio", 9_600_000),
      scooter("Amio S", "amio-s", 9_600_000),
      scooter("Amio S2", "amio-s2", 12_500_000),
      scooter("Flazz", "flazz", 12_200_000),
      scooter("Flazz Max", "flazz-max", 10_500_000),
      scooter("ZGoo", "zgoo", 11_300_000),
      scooter("Evo Lite", "evo-lite", 13_200_000),
      scooter("VF DrgnFly", "vf-drgnfly", 18_690_000),
      scooter("Evo Grand Lite", "evo-grand-lite", 14_500_000),
      scooter("Evo Lite Neo", "evo-lite-neo", 14_400_000),
    ],
  },
];

/** Link công cụ, label = Nav.tools.<key> */
export type ToolIcon = "compare" | "testDrive" | "rollingCost" | "installment" | "usageCost";
export interface NavLink<K extends string = string> {
  key: K;
  href: string;
  icon?: ToolIcon;
}

export const carTools: NavLink[] = [
  { key: "compare", href: "/so-sanh", icon: "compare" },
  { key: "testDrive", href: "/lai-thu", icon: "testDrive" },
  { key: "rollingCost", href: "/du-toan/lan-banh", icon: "rollingCost" },
  { key: "installment", href: "/du-toan/tra-gop", icon: "installment" },
];
export const carBuyOnline: NavLink = { key: "buyCarOnline", href: "/o-to" };

export const scooterTools: NavLink[] = [
  { key: "usageCost", href: "/du-toan/xe-may-dien", icon: "usageCost" },
  { key: "testDrive", href: "/lai-thu", icon: "testDrive" },
];
export const scooterBuyOnline: NavLink = { key: "buyScooterOnline", href: "/xe-may-dien" };

/** Hậu mãi: 3 nhóm, mỗi nhóm có các link nội dung (route /hau-mai/[slug]) */
export const afterSalesGroups: NavTab<NavLink>[] = [
  {
    key: "car",
    items: [
      { key: "warranty", href: "/hau-mai/chinh-sach-bao-hanh-oto" },
      { key: "maintenance", href: "/hau-mai/dich-vu-bao-duong-oto" },
      { key: "repair", href: "/hau-mai/dich-vu-sua-chua-oto" },
      { key: "rescue", href: "/hau-mai/thong-tin-cuu-ho-oto" },
    ],
  },
  {
    key: "scooter",
    items: [
      { key: "warranty", href: "/hau-mai/chinh-sach-bao-hanh-xe-may" },
      { key: "maintenance", href: "/hau-mai/dich-vu-bao-duong-xe-may" },
      { key: "repair", href: "/hau-mai/dich-vu-sua-chua-xe-may" },
    ],
  },
  {
    key: "bus",
    items: [
      { key: "warranty", href: "/hau-mai/chinh-sach-bao-hanh-ebus" },
      { key: "maintenance", href: "/hau-mai/dich-vu-bao-duong-ebus" },
      { key: "repair", href: "/hau-mai/dich-vu-sua-chua-ebus" },
      { key: "rescue", href: "/hau-mai/thong-tin-cuu-ho-ebus" },
    ],
  },
];

/** Thẻ ảnh lớn bên phải mega menu (ảnh nền lấy theo site gốc) */
export interface NavCard extends NavLink {
  image: string;
}

/** 3 thẻ lớn bên phải mega menu hậu mãi */
export const afterSalesCards: NavCard[] = [
  {
    key: "bookService",
    href: "/dat-lich-dich-vu",
    image: "/images/vinfast/statics/images/aftersale-shared/menu-cta-booking-2.jpg.webp",
  },
  {
    key: "findWorkshop",
    href: "/showroom-tram-sac",
    image: "/images/vinfast/statics/images/aftersale-shared/menu-cta-workshop-1.jpg.webp",
  },
  {
    key: "manuals",
    href: "/hau-mai/tai-lieu-o-to",
    image: "/images/vinfast/statics/images/aftersale-shared/menu-cta-document.jpg.webp",
  },
];

export const chargingGroups: NavTab<NavLink>[] = [
  {
    key: "car",
    items: [
      { key: "chargingStations", href: "/pin-tram-sac/tram-sac-oto-dien" },
      { key: "batteryRental", href: "/pin-tram-sac/thue-pin-o-to-dien" },
    ],
  },
  {
    key: "scooter",
    items: [
      { key: "chargingStations", href: "/pin-tram-sac/tram-sac-xe-may-dien" },
      { key: "batterySwap", href: "/pin-tram-sac/tu-doi-pin-xe-may-dien" },
      { key: "batteryRental", href: "/pin-tram-sac/thue-pin-xe-may-dien" },
    ],
  },
];
export const chargingCard: NavCard = {
  key: "findCharging",
  href: "/showroom-tram-sac",
  image: "/images/vinfast/01_anh-mega-menu_5.webp",
};

/** Link đơn trên thanh menu chính (không có mega menu) */
export const simpleLinks = {
  about: "/gioi-thieu",
  accessories: "/phu-kien",
  energy: "/pin-tram-sac/luu-tru-nang-luong",
} as const;

/** Các nhóm trong menu hamburger (giống hamburger-menu-v2 của site gốc) */
export const hamburgerGroups: NavTab<NavLink>[] = [
  {
    key: "utilities",
    items: [
      { key: "testDrive", href: "/lai-thu" },
      { key: "compare", href: "/so-sanh" },
      { key: "rollingCost", href: "/du-toan/lan-banh" },
      { key: "installment", href: "/du-toan/tra-gop" },
      { key: "loanAppraisal", href: "/tham-dinh-vay" },
      { key: "bookService", href: "/dat-lich-dich-vu" },
      { key: "usageCost", href: "/du-toan/xe-may-dien" },
    ],
  },
  {
    key: "shopping",
    items: [
      { key: "accessories", href: "/phu-kien" },
      { key: "eStore", href: "https://shop.vinfastauto.com/vn_vi/" },
    ],
  },
  {
    key: "news",
    items: [
      { key: "newsCompanyShort", href: "/tin-tuc/cong-ty" },
      { key: "newsCarsShort", href: "/tin-tuc/o-to-dien" },
      { key: "newsScootersShort", href: "/tin-tuc/xe-may-dien" },
    ],
  },
  {
    key: "support",
    items: [
      { key: "findShowroom", href: "/showroom-tram-sac" },
      { key: "faq", href: "/hau-mai/cau-hoi-thuong-gap" },
      { key: "manuals", href: "/hau-mai/tai-lieu-o-to" },
      { key: "hotline", href: "tel:1900232389" },
    ],
  },
];
