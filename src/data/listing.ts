/**
 * Dữ liệu trang danh sách /o-to và /xe-may-dien (SPEC F-11), lấy từ
 * vinfastauto.com/vn_vi/mua-xe-o-to-dien-truc-tuyen và /mua-xe-may-dien-truc-tuyen ngày 2026-12-19.
 * Mô tả xe là dữ liệu song ngữ (SPEC NF-04: dữ liệu xe có trường i18n).
 * TODO(T-20): chuyển sang bảng Vehicle trong database.
 */
import { heroSlides, scooterGroups } from "./home";

const CMS = "https://static-cms-prod.vinfastauto.com";

export type Localized = { vi: string; en: string };

export type CatalogItem = {
  slug: string;
  name: string;
  /** Nhóm để lọc: personal/service (ô tô), premium/mid/basic (xe máy) */
  group: string;
  price: number;
  image: string;
  description?: Localized;
  isNew?: boolean;
};

const car = (
  slug: string,
  name: string,
  group: "personal" | "service",
  price: number,
  file: string,
  vi: string,
  en: string,
): CatalogItem => ({ slug, name, group, price, image: `${CMS}/${file}`, description: { vi, en } });

export const carCatalog: CatalogItem[] = [
  car(
    "vf-2",
    "VF 2",
    "personal",
    188_000_000,
    "vinfast-vf2-mau-xanh-menu.webp",
    "Xe điện đô thị cỡ nhỏ",
    "Compact city EV",
  ),
  car(
    "vf-3",
    "VF 3",
    "personal",
    285_000_000,
    "vinfast-vf3-mau-vang-menu.webp",
    "Xe điện đô thị cỡ nhỏ",
    "Compact city EV",
  ),
  car(
    "vf-5",
    "VF 5",
    "personal",
    496_000_000,
    "vinfast-vf5-mau-xam-menu.webp",
    "SUV cỡ nhỏ hạng A",
    "A-segment compact SUV",
  ),
  car(
    "vf-5-moi",
    "VF 5 Premium",
    "personal",
    540_000_000,
    "vinfast-vf5-premium-mau-be-menu-20261211.webp",
    "SUV cỡ nhỏ hạng A",
    "A-segment compact SUV",
  ),
  car(
    "vf-6-moi",
    "VF 6 Mới",
    "personal",
    646_000_000,
    "vinfast-vf6-moi-mau-trang-menu-20261211.webp",
    "SUV cỡ nhỏ hạng B",
    "B-segment compact SUV",
  ),
  car(
    "vf-6",
    "VF 6",
    "personal",
    646_000_000,
    "vinfast-vf6-mau-do-menu.webp",
    "SUV cỡ nhỏ hạng B",
    "B-segment compact SUV",
  ),
  car(
    "vf-7",
    "VF 7",
    "personal",
    740_000_000,
    "vinfast-vf7-mau-xanh-menu.webp",
    "C-SUV thể thao",
    "Sporty C-SUV",
  ),
  car(
    "vf-mpv-7",
    "VF MPV 7",
    "personal",
    750_000_000,
    "vinfast-vf-mpv7-mau-xanh-menu.webp",
    "Xe điện MPV 7 chỗ",
    "7-seat electric MPV",
  ),
  car(
    "vf-wild",
    "VF Wild",
    "personal",
    860_000_000,
    "vinfast-vf-wild-mau-xam-menu.webp",
    "Xe bán tải điện",
    "Electric pickup",
  ),
  car(
    "vf-8",
    "VF 8",
    "personal",
    898_000_000,
    "vinfast-vf8-mau-xanh-menu.webp",
    "D-SUV đẳng cấp",
    "Premium D-SUV",
  ),
  car(
    "vf-8-the-he-moi",
    "VF 8 Thế hệ mới",
    "personal",
    899_000_000,
    "vinfast-vf8-mau-cam-trang-den-menu.webp",
    "D-SUV mới cho gia đình Việt",
    "The new D-SUV for Vietnamese families",
  ),
  car(
    "vf-9",
    "VF 9",
    "personal",
    1_348_000_000,
    "vinfast-vf9-mau-xam-menu.webp",
    "E-SUV doanh nhân",
    "Executive E-SUV",
  ),
  car(
    "vf-5-green",
    "VF 5 Green",
    "service",
    460_000_000,
    "vinfast-vf5-green-menu-ngang-20261211.webp",
    "SUV cỡ nhỏ hạng A phục vụ kinh doanh",
    "A-segment SUV for business",
  ),
  car(
    "vf-limo-green",
    "VF Limo Green",
    "service",
    699_000_000,
    "vinfast-vf-limo-green-mau-trang-menu-04122026.webp",
    "Limo - MPV 7 chỗ linh hoạt vận doanh",
    "Flexible 7-seat MPV for ride services",
  ),
  car(
    "herio-green",
    "Herio Green",
    "service",
    450_000_000,
    "vinfast-herio-green-mau-den-menu.webp",
    "A-SUV phục vụ kinh doanh",
    "A-SUV for business",
  ),
  car(
    "ec-van",
    "EC Van",
    "service",
    248_000_000,
    "vinfast-ec-van-mau-xanh-menu.webp",
    "Xe tải điện đô thị cỡ nhỏ",
    "Compact urban electric van",
  ),
];

/** Xe máy: dùng lại dữ liệu trang chủ (ảnh, giá), nhóm theo phân khúc */
const NEW_SCOOTERS = new Set(["rasad", "sadie"]);
export const scooterCatalog: CatalogItem[] = scooterGroups.flatMap((g) =>
  g.items.map((v) => {
    const slug = v.href.split("/").pop()!;
    return {
      slug,
      name: v.name,
      group: g.key,
      price: v.price,
      image: v.image,
      isNew: NEW_SCOOTERS.has(slug),
    };
  }),
);

/** Banner đầu trang danh sách: dùng lại các banner trang chủ, đúng thứ tự site gốc */
const pick = (...keys: string[]) => keys.map((k) => heroSlides.find((s) => s.key === k)!);
export const carListingSlides = pick("vf5", "vf6", "greenSwitch", "mpv7", "saving");
export const scooterListingSlides = pick("twoStyles", "refined");

export const listingImages = {
  o2oBackground: `${CMS}/o2o-bg.webp`,
  o2oCar: `${CMS}/vf9-top.webp`,
  testDrive: `${CMS}/test-drive.webp`,
  values: [
    `${CMS}/giao-dich-an-tam.webp`,
    `${CMS}/values-2.webp`,
    `${CMS}/values-3.webp`,
    `${CMS}/values-4.webp`,
    `${CMS}/values-5.webp`,
  ],
  processPay: `${CMS}/tra-thang.webp`,
  processLoan: `${CMS}/tra-gop.webp`,
  processCar: `${CMS}/process-car-vf8.webp`,
  leadBackground: `${CMS}/lead-form-bg-tall.webp`,
  tools: {
    compare: `${CMS}/tool-compare.webp`,
    rollingCost: `${CMS}/tool-wheel.webp`,
    installment: `${CMS}/tool-loan.webp`,
  },
};
