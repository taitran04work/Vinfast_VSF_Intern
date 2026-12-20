/**
 * Dữ liệu trang chủ (SPEC F-10), lấy từ vinfastauto.com/vn_vi ngày 2026-12-19.
 * Ảnh nằm ở public/images/vinfast (tải từ CDN VinFast bằng `npm run assets:fetch`).
 * Tên xe và thông số kỹ thuật giữ nguyên; nhãn và đơn vị dịch qua messages Home.specs / Home.units.
 */

const CMS = "/images/vinfast";
const img = (file: string) => `${CMS}/${file}`;

/* ---------- Hero ---------- */

export type HeroSlide = {
  /** key trong Home.hero.slides (dùng làm alt) */
  key: string;
  desktop: string;
  mobile: string;
  href: string;
};

export const heroSlides: HeroSlide[] = [
  {
    key: "saving",
    desktop: img("hinh-anh-banner-tiet-kiem-tren-tung-km-desktop-0411.webp"),
    mobile: img("hinh-anh-banner-tiet-kiem-tren-tung-km-mobile-0411.webp"),
    href: "/o-to",
  },
  {
    key: "vf6",
    desktop: img("banner-vf6-new-desktop_0.webp"),
    mobile: img("banner-vf6-new-mobile_0.webp"),
    href: "/o-to/vf-6-moi",
  },
  {
    key: "vf5",
    desktop: img("banner-vf5-new-desktop-1.webp"),
    mobile: img("banner-vf5-new-mobile-1.webp"),
    href: "/o-to/vf-5-moi",
  },
  {
    key: "twoStyles",
    desktop: img("hinh-anh-banner-hai-phong-cach-desktop-0212.webp"),
    mobile: img("hinh-anh-banner-hai-phong-cach-mobile-0212.webp"),
    href: "/xe-may-dien",
  },
  {
    key: "greenSwitch",
    desktop: img("hinh-anh-banner-chuyen-doi-xanh-desktop-0411.webp"),
    mobile: img("hinh-anh-banner-chuyen-doi-xanh-mobile-0411.webp"),
    href: "/o-to",
  },
  {
    key: "refined",
    desktop: img("hinh-anh-banner-tinh-te-hon-desktop-0212.webp"),
    mobile: img("hinh-anh-banner-tinh-te-hon-mobile-0212.webp"),
    href: "/xe-may-dien",
  },
  {
    key: "mpv7",
    desktop: img("hinh-anh-banner-vf-mpv-7-dai-gia-dinh-desktop-0311.webp"),
    mobile: img("hinh-anh-banner-vf-mpv-7-dai-gia-dinh-mobile-0311.webp"),
    href: "/o-to/vf-mpv-7",
  },
];

/* ---------- Màn mở đầu trang chủ (components/home/home-hero.tsx) ---------- */

export type HomeHeroSlide = {
  /** key trong Home.intro.slides */
  key: string;
  /** Ảnh ngoại cảnh không có chữ in sẵn (chữ đặt bằng HTML) */
  image: string;
  /** object-position khi cắt ảnh theo khung màn hình (điện thoại cắt dọc) */
  focus: string;
  href: string;
};

export const homeHeroSlides: HomeHeroSlide[] = [
  {
    key: "vf9",
    image: img("statics/car/vf9/hinh-anh-vinfast-vf9-exterior-slider-1-desktop.webp"),
    focus: "35% 60%",
    href: "/o-to/vf-9",
  },
  {
    key: "vf3",
    image: img(
      "statics/car/vf3/xe-dien-vinfast-vf3-ngoai-that-mat-truoc-mau-vang-do-thi-desktop.webp",
    ),
    focus: "55% 70%",
    href: "/o-to/vf-3",
  },
  {
    key: "road",
    image: img("statics/car/vf9/hinh-anh-vinfast-vf9-bottom-banner-desktop.webp"),
    focus: "40% 70%",
    href: "/o-to",
  },
  {
    key: "charging",
    image: img("oto-tram-sac-hero-banner.webp"),
    focus: "30% 40%",
    href: "/showroom-tram-sac",
  },
];

/** Ảnh nền panel cuối trang chủ (lời mời lái thử + công cụ mua xe) */
export const homeStart = {
  image: img("statics/car/vf9/hinh-anh-vinfast-vf9-exterior-slider-3-desktop.webp"),
};

/** Mẫu xe trên hai phòng trưng bày 3D của trang chủ, theo thứ tự hiển thị (slug trong danh mục) */
export const showroomCars = ["vf-3", "vf-5", "vf-6", "vf-7", "vf-8", "vf-9", "vf-mpv-7", "vf-wild"];
export const showroomScooters = [
  "rasad",
  "vero-x",
  "viper",
  "kinet",
  "feliz-2027",
  "evo-grand",
  "flazz",
  "vf-drgnfly",
];

/* ---------- Xe (ô tô + xe máy) ---------- */

export type SpecLabel =
  | "carLine"
  | "seats"
  | "range"
  | "rangeHybrid"
  | "topSpeed"
  | "rangePerCharge"
  | "maxPower"
  | "trunk"
  | "motorPower"
  | "battery";

export type SpecUnit =
  "seat" | "kmNedc" | "kmWltp" | "kmh" | "kmPerCharge" | "kmPerCharge2" | "watt" | "liter" | "volt";

export type Spec = {
  label: SpecLabel;
  /** Số: hiển thị theo locale (326,4 / 326.4) */
  num?: number;
  /** Chữ giữ nguyên (D-SUV, 6-7) */
  text?: string;
  /** Chữ cần dịch: key trong Home.specValues */
  textKey?: "pickup";
  approx?: boolean;
  unit?: SpecUnit;
};

export type ShowcaseVehicle = {
  name: string;
  href: string;
  image: string;
  price: number;
  specs: [Spec, Spec, Spec];
};

export type ShowcaseGroup = {
  /** key trong Nav.tabs */
  key: string;
  items: ShowcaseVehicle[];
};

const carSpecs = (
  line: string,
  seats: number | string,
  range: number,
  unit: SpecUnit = "kmNedc",
): [Spec, Spec, Spec] => [
  { label: "carLine", text: line },
  typeof seats === "number"
    ? { label: "seats", num: seats, unit: "seat" }
    : { label: "seats", text: seats, unit: "seat" },
  { label: "range", num: range, unit },
];

const car = (
  name: string,
  slug: string,
  file: string,
  price: number,
  specs: [Spec, Spec, Spec],
): ShowcaseVehicle => ({ name, href: `/o-to/${slug}`, image: img(file), price, specs });

export const carGroups: ShowcaseGroup[] = [
  {
    key: "personal",
    items: [
      car("VF WILD", "vf-wild", "vinfast-vf-wild-mau-xam-home.webp", 860_000_000, [
        { label: "carLine", textKey: "pickup" },
        { label: "seats", num: 5, unit: "seat" },
        { label: "rangeHybrid", num: 1000, approx: true, unit: "kmNedc" },
      ]),
      car(
        "VF 2",
        "vf-2",
        "vinfast-vf2-mau-vang-home_0.webp",
        188_000_000,
        carSpecs("MiniCar", 4, 210),
      ),
      car(
        "VF 8 THẾ HỆ MỚI",
        "vf-8-the-he-moi",
        "vinfast-vf8-all-new-mau-do-home.webp",
        899_000_000,
        carSpecs("D-SUV", 5, 480),
      ),
      car(
        "VF MPV 7",
        "vf-mpv-7",
        "vinfast-vf-mpv7-mau-nau-home.webp",
        750_000_000,
        carSpecs("MPV", 7, 450),
      ),
      car(
        "VF 3",
        "vf-3",
        "vinfast-vf3-mau-vang-home.webp",
        285_000_000,
        carSpecs("MiniCar", 4, 210),
      ),
      car(
        "VF 5",
        "vf-5",
        "vinfast-vf5-mau-bac-home.webp",
        496_000_000,
        carSpecs("A-SUV", 5, 326.4),
      ),
      car(
        "VF 5 Mới",
        "vf-5-moi",
        "vinfast-vf5-premium-home-1311.webp",
        540_000_000,
        carSpecs("A-SUV", 5, 370),
      ),
      car(
        "VF 6",
        "vf-6",
        "vinfast-vf6-eco-mau-do-home.webp",
        646_000_000,
        carSpecs("B-SUV", 5, 485),
      ),
      car(
        "VF 6 MỚI",
        "vf-6-moi",
        "vinfast-vf6-moi-home.webp",
        646_000_000,
        carSpecs("B-SUV", 5, 510),
      ),
      car(
        "VF 7",
        "vf-7",
        "vinfast-vf7-mau-den-home.webp",
        740_000_000,
        carSpecs("C-SUV", 5, 500.5),
      ),
      car("VF 8", "vf-8", "vinfast-vf8-mau-xanh-home.webp", 898_000_000, carSpecs("D-SUV", 5, 635)),
      car(
        "VF 9",
        "vf-9",
        "vinfast-vf9-mau-xam-home.webp",
        1_300_000_000,
        carSpecs("E-SUV", "6-7", 626, "kmWltp"),
      ),
    ],
  },
  {
    key: "service",
    items: [
      car(
        "Minio Green",
        "minio-green",
        "vinfast-minio-green-mau-hong-ngang-home.webp",
        188_000_000,
        carSpecs("MiniCar", 4, 210),
      ),
      car(
        "Herio Green",
        "herio-green",
        "vinfast-herio-green-mau-xam-ngang-home.webp",
        450_000_000,
        carSpecs("A-SUV", 5, 326),
      ),
      car(
        "VF 5 Green",
        "vf-5-green",
        "homepage_vf5_green_1920.webp",
        460_000_000,
        carSpecs("A-SUV", 5, 320),
      ),
      car(
        "EC Van",
        "ec-van",
        "vinfast-ec-van-mau-trang-home.webp",
        248_000_000,
        carSpecs("VAN", 2, 175),
      ),
      car(
        "Nerio Green",
        "nerio-green",
        "vinfast-nerio-green-mau-xam-ngang-home.webp",
        668_000_000,
        carSpecs("B-SUV", 5, 318.6),
      ),
      car(
        "VF Limo Green",
        "vf-limo-green",
        "vinfast-vf-limo-green-home-04122026.webp",
        699_000_000,
        carSpecs("MPV", 7, 450),
      ),
    ],
  },
];

type ScooterExtra = { trunk: number } | { power: number };

const scooterSpecs = (
  speed: number,
  range: number,
  extra: ScooterExtra,
  { approx = false, twoBatteries = false } = {},
): [Spec, Spec, Spec] => [
  { label: "topSpeed", num: speed, unit: "kmh" },
  {
    label: "rangePerCharge",
    num: range,
    approx,
    unit: twoBatteries ? "kmPerCharge2" : "kmPerCharge",
  },
  "trunk" in extra
    ? { label: "trunk", num: extra.trunk, unit: "liter" }
    : { label: "maxPower", num: extra.power, unit: "watt" },
];

const scooter = (
  name: string,
  slug: string,
  file: string,
  price: number,
  specs: [Spec, Spec, Spec],
): ShowcaseVehicle => ({ name, href: `/xe-may-dien/${slug}`, image: img(file), price, specs });

const approx = { approx: true };
const twoBat = { twoBatteries: true };
const approx2 = { approx: true, twoBatteries: true };

export const scooterGroups: ShowcaseGroup[] = [
  {
    key: "premium",
    items: [
      scooter(
        "RASAD",
        "rasad",
        "hinh-anh-vinfast-rasad-mau-nau-tia-home.webp",
        65_900_000,
        scooterSpecs(100, 160, { power: 7500 }),
      ),
      scooter(
        "SADIE",
        "sadie",
        "hinh-anh-vinfast-sadie-mau-nau-tia-home.webp",
        51_900_000,
        scooterSpecs(100, 160, { power: 7500 }),
      ),
      scooter(
        "VIPER",
        "viper",
        "vinfast-viper-home.webp",
        29_000_000,
        scooterSpecs(70, 156, { power: 3000 }, approx),
      ),
      scooter(
        "KINET",
        "kinet",
        "vinfast-kinet-mau-xam-ngang-home.webp",
        34_000_000,
        scooterSpecs(90, 145, { power: 5200 }, approx),
      ),
      scooter(
        "VERO X",
        "vero-x",
        "vinfast-verox-home.webp",
        34_900_000,
        scooterSpecs(70, 262, { trunk: 35 }, twoBat),
      ),
    ],
  },
  {
    key: "mid",
    items: [
      scooter(
        "Kyo",
        "kyo",
        "vinfast-kyo-mau-nau-ngang-home.webp",
        25_000_000,
        scooterSpecs(70, 160, { power: 3000 }, approx),
      ),
      scooter(
        "Feliz 2027",
        "feliz-2027",
        "vinfast-feliz-2027-mau-trang-ngang-home.webp",
        23_900_000,
        scooterSpecs(70, 262, { power: 2800 }, approx),
      ),
      scooter(
        "Feliz",
        "feliz-2025",
        "vinfast-feliz-mau-xanh-ngang-home.webp",
        23_000_000,
        scooterSpecs(70, 262, { trunk: 34 }, twoBat),
      ),
      scooter(
        "Feliz II",
        "feliz-ii",
        "vinfast-feliz-ii-mau-do-den-ngang-home.webp",
        19_000_000,
        scooterSpecs(70, 156, { power: 3000 }, approx),
      ),
    ],
  },
  {
    key: "basic",
    items: [
      scooter(
        "Evo Grand II",
        "evo-grand-ii",
        "vinfast-evo-grand-ii-mau-do-home.webp",
        22_900_000,
        scooterSpecs(70, 262, { power: 2250 }, approx2),
      ),
      scooter(
        "Evo Grand Limited",
        "evo-grand-limited",
        "vinfast-evo-grand-limited-mau-xanh-home_0.webp",
        26_900_000,
        scooterSpecs(70, 262, { power: 2250 }, approx2),
      ),
      scooter(
        "Evo Grand Premia",
        "evo-grand-premia",
        "vinfast-evo-grand-premia-mau-nau-home.webp",
        24_900_000,
        scooterSpecs(70, 262, { power: 2250 }, approx2),
      ),
      scooter(
        "Evo Grand",
        "evo-grand",
        "vinfast-evo-grand-mau-xanh-ngang-home.webp",
        19_500_000,
        scooterSpecs(70, 262, { trunk: 35 }, twoBat),
      ),
      scooter(
        "Evo",
        "evo",
        "vinfast-evo-mau-do-ngang-home.webp",
        15_800_000,
        scooterSpecs(70, 165, { trunk: 12 }, approx2),
      ),
      scooter(
        "Evo Lite",
        "evo-lite",
        "vinfast-evo-lite-mau-xanh-ngang-home.webp",
        13_200_000,
        scooterSpecs(49, 165, { power: 2300 }, approx),
      ),
      scooter(
        "Evo Grand Lite",
        "evo-grand-lite",
        "vinfast-evo-grand-lite-mau-tim-ngang-home.webp",
        14_500_000,
        scooterSpecs(48, 198, { trunk: 35 }, twoBat),
      ),
      scooter(
        "Evo Lite Neo",
        "evo-lite-neo",
        "vinfast-evo-lite-neo-mau-xanh-ngang-home.webp",
        14_400_000,
        scooterSpecs(49, 78, { trunk: 17 }),
      ),
      scooter(
        "Flazz",
        "flazz",
        "vinfast-flazz-mau-do-ngang-home.webp",
        12_200_000,
        scooterSpecs(39, 135, { trunk: 14 }, twoBat),
      ),
      scooter(
        "Flazz Max",
        "flazz-max",
        "vinfast-flazz-max-mau-cam-ngang-home.webp",
        10_500_000,
        scooterSpecs(49, 87, { power: 1500 }, approx),
      ),
      scooter(
        "Zgoo",
        "zgoo",
        "vinfast-zgoo-mau-xanh-ngang-home.webp",
        11_300_000,
        scooterSpecs(39, 70, { trunk: 14 }),
      ),
      scooter(
        "Amio",
        "amio",
        "vinfast-amio-mau-xam-ngang-home.webp",
        9_600_000,
        scooterSpecs(30, 65, { power: 800 }, approx),
      ),
      scooter(
        "Amio S",
        "amio-s",
        "vinfast-amio-s-mau-trang-ngang-home.webp",
        9_600_000,
        scooterSpecs(25, 65, { power: 800 }, approx),
      ),
      scooter(
        "Amio S2",
        "amio-s2",
        "vinfast-amio-s2-home_0.webp",
        12_500_000,
        scooterSpecs(25, 65, { power: 800 }, approx),
      ),
      scooter("VF DrgnFly", "vf-drgnfly", "vinfast-drgnfly-mau-den-ngang-home.webp", 18_600_000, [
        { label: "motorPower", num: 250, unit: "watt" },
        { label: "rangePerCharge", num: 110, unit: "kmPerCharge" },
        { label: "battery", num: 47.2, unit: "volt" },
      ]),
    ],
  },
];

/* ---------- Hành trình sở hữu (dải lướt ngang) ---------- */

/** Các bước sở hữu xe VinFast, mỗi bước dẫn tới trang tương ứng. Chữ ở Home.journey.steps.<key> */
export const journeySteps = [
  { key: "testDrive", image: img("test-drive.webp"), href: "/lai-thu" },
  { key: "deposit", image: img("values-2.webp"), href: "/dat-coc/o-to" },
  { key: "charging", image: img("oto-tram-sac-hero-banner.webp"), href: "/showroom-tram-sac" },
  { key: "service", image: img("values-5.webp"), href: "/dat-lich-dich-vu" },
  { key: "care", image: img("values-3.webp"), href: "/hau-mai/chinh-sach-bao-hanh-oto" },
  { key: "roadTrip", image: img("lead-form-bg-tall.webp"), href: "/o-to" },
] as const;

/* ---------- Reveal ---------- */

export const reveal = {
  globe: img("hinh-anh-manh-liet-vi-tuong-lai-xanh-2709.webp"),
  car: img("vinfast-vf9-top-home.webp"),
};

/* ---------- Hệ sinh thái ---------- */

export const ecosystemFeatures = [
  { key: "buy", icon: img("icon-car-filled.webp") },
  { key: "afterSales", icon: img("icon-after-sales-filled.webp") },
  { key: "charging", icon: img("thunderbolt-icon.webp") },
] as const;

export const ecosystemMap = img("hinh-anh-he-sinh-thai-toan-dien-desktop-0210.webp");

/* ---------- Công cụ ---------- */

export const homeTools = [
  { key: "testDrive", href: "/lai-thu", icon: img("steering.webp") },
  { key: "compare", href: "/so-sanh", icon: img("icon-vinfatst-ecar.webp") },
  { key: "rollingCost", href: "/du-toan/lan-banh", icon: img("wheel.webp") },
  { key: "usageCost", href: "/du-toan/xe-may-dien", icon: img("icon-vinfast-ebike.webp") },
  { key: "installment", href: "/du-toan/tra-gop", icon: img("money.webp") },
] as const;
