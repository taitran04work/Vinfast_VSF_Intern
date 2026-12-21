/** Phụ kiện xe (trang /phu-kien). Giá tham khảo cho bản demo; mua thật trên VF eStore. */
export type AccessoryLocale = "vi" | "en";
type L10n = Record<AccessoryLocale, string>;

export const ACCESSORY_CATEGORIES = ["car", "scooter", "charging", "lifestyle"] as const;
export type AccessoryCategory = (typeof ACCESSORY_CATEGORIES)[number];

export const ACCESSORY_CATEGORY_LABEL: Record<AccessoryCategory | "all", L10n> = {
  all: { vi: "Tất cả", en: "All" },
  car: { vi: "Ô tô", en: "Cars" },
  scooter: { vi: "Xe máy điện", en: "E-scooters" },
  charging: { vi: "Sạc & pin", en: "Charging & battery" },
  lifestyle: { vi: "Phong cách sống", en: "Lifestyle" },
};

/** Tên icon lucide cho thẻ không có ảnh */
export type AccessoryIcon = "helmet" | "shield" | "box" | "cable" | "sun" | "phone";

export type Accessory = {
  id: string;
  category: AccessoryCategory;
  name: L10n;
  desc: L10n;
  price: number;
  image?: string;
  /** Ảnh dạng biểu tượng (wheel, steering): hiện nhỏ trong ô tròn như icon */
  imageIsIcon?: boolean;
  icon?: AccessoryIcon;
  isNew?: boolean;
};

const IMG = "/images/vinfast";

export const ACCESSORIES: Accessory[] = [
  {
    id: "wall-charger-7kw",
    category: "charging",
    name: { vi: "Bộ sạc treo tường 7,4 kW", en: "7.4 kW wall charger" },
    desc: { vi: "Sạc tại nhà nhanh, an toàn", en: "Fast, safe home charging" },
    price: 12_900_000,
    image: `${IMG}/hinh-anh-bo-sac-treo-tuong.webp`,
    isNew: true,
  },
  {
    id: "portable-charger",
    category: "charging",
    name: { vi: "Bộ sạc di động 2,2 kW", en: "2.2 kW portable charger" },
    desc: { vi: "Cắm ổ điện gia đình, mang theo mọi nơi", en: "Plugs into any home outlet" },
    price: 6_500_000,
    icon: "cable",
  },
  {
    id: "battery-cover",
    category: "charging",
    name: { vi: "Tấm che gầm pin", en: "Battery underbody shield" },
    desc: { vi: "Bảo vệ pin khỏi va đập, đá văng", en: "Protects the battery from debris" },
    price: 3_200_000,
    image: `${IMG}/hinh-anh-tam-che-pin.webp`,
  },
  {
    id: "alloy-wheel-19",
    category: "car",
    name: { vi: "La-zăng hợp kim 19 inch", en: "19-inch alloy wheel" },
    desc: { vi: "Thiết kế thể thao, nhẹ và bền", en: "Sporty, light and durable" },
    price: 8_900_000,
    image: `${IMG}/wheel.webp`,
    imageIsIcon: true,
  },
  {
    id: "leather-steering",
    category: "car",
    name: { vi: "Bọc vô-lăng da cao cấp", en: "Premium leather steering cover" },
    desc: { vi: "Cầm chắc tay, sang trọng", en: "Firm grip, refined feel" },
    price: 1_250_000,
    image: `${IMG}/steering.webp`,
    imageIsIcon: true,
  },
  {
    id: "floor-mats",
    category: "car",
    name: { vi: "Thảm lót sàn 3D", en: "3D floor mats" },
    desc: { vi: "Vừa khít từng mẫu xe, dễ vệ sinh", en: "Custom fit, easy to clean" },
    price: 1_890_000,
    icon: "shield",
  },
  {
    id: "phone-holder",
    category: "car",
    name: { vi: "Giá đỡ điện thoại sạc không dây", en: "Wireless-charging phone mount" },
    desc: { vi: "Gắn chắc chắn, sạc nhanh 15 W", en: "Secure mount, 15 W charging" },
    price: 990_000,
    icon: "phone",
  },
  {
    id: "helmet",
    category: "scooter",
    name: { vi: "Mũ bảo hiểm VinFast 3/4", en: "VinFast 3/4 helmet" },
    desc: { vi: "Đạt chuẩn an toàn, nhẹ, thoáng khí", en: "Certified, light and airy" },
    price: 650_000,
    icon: "helmet",
  },
  {
    id: "scooter-box",
    category: "scooter",
    name: { vi: "Thùng sau xe máy điện", en: "E-scooter top box" },
    desc: { vi: "Dung tích 30 L, khoá an toàn", en: "30 L capacity with lock" },
    price: 1_150_000,
    icon: "box",
  },
  {
    id: "scooter-cover",
    category: "scooter",
    name: { vi: "Áo trùm xe chống nắng", en: "Sun-proof scooter cover" },
    desc: { vi: "Chống UV, chống bụi và mưa", en: "UV, dust and rain protection" },
    price: 350_000,
    icon: "sun",
  },
  {
    id: "umbrella",
    category: "lifestyle",
    name: { vi: "Ô gấp VinFast", en: "VinFast folding umbrella" },
    desc: { vi: "Gọn nhẹ, chống gió tốt", en: "Compact and windproof" },
    price: 390_000,
    image: `${IMG}/unbrella.webp`,
  },
  {
    id: "lego-vf",
    category: "lifestyle",
    name: { vi: "Bộ xếp hình xe VinFast", en: "VinFast building-block car" },
    desc: { vi: "Quà tặng thú vị cho mọi lứa tuổi", en: "A fun gift for all ages" },
    price: 790_000,
    image: `${IMG}/hinh-anh-bo-xep-hinh-lego.webp`,
    isNew: true,
  },
];

export const ESTORE_URL = "https://shop.vinfastauto.com/vn_vi/";
