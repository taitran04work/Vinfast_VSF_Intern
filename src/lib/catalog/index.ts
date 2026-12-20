/**
 * Danh mục dùng chung với API (SPEC §6.1): data/catalog/*.json. Next.js đọc lúc build để prerender trang
 * công khai, không gọi API hay DB. API seed cùng các file này vào PostgreSQL và tính giá từ đó.
 *
 * Sửa dữ liệu xe/tỉnh/địa điểm: sửa JSON, rồi chạy lại seed của API (`uv run python -m app.seed`).
 */
import type { FeeConfig, LoanConfig } from "@/lib/estimate";
import carSpecsFile from "../../../data/catalog/car-specs.json";
import feesFile from "../../../data/catalog/fees.json";
import loansFile from "../../../data/catalog/loans.json";
import locationsFile from "../../../data/catalog/locations.json";
import provincesFile from "../../../data/catalog/provinces.json";
import servicesFile from "../../../data/catalog/services.json";
import vehiclesFile from "../../../data/catalog/vehicles.json";

export type VehicleType = "car" | "scooter" | "bus";
export type VehicleGroup = "personal" | "service" | "ice" | "premium" | "mid" | "basic";

export type CatalogVariant = { slug: string; name: string; price: number };
export type CatalogColor = {
  slug: string;
  name: string;
  hex: string;
  tier: "basic" | "premium";
  surcharge: number;
  type: "exterior" | "interior";
};
export type CatalogBattery = { kind: "included" | "rental"; priceDelta: number };

export type CatalogVehicle = {
  slug: string;
  name: string;
  type: VehicleType;
  group: VehicleGroup;
  segment: string | null;
  seats: number;
  seatsLabel: string | null;
  rangeKm: number | null;
  rangeStandard: string | null;
  basePrice: number;
  depositAmount: number;
  image: string | null;
  order: number;
  active: boolean;
  variants: CatalogVariant[];
  colors: CatalogColor[];
  batteryOptions: CatalogBattery[];
  specs?: Record<string, number | string | null>;
};

export type Province = { code: string; name: string; lat: number; lng: number };

export type LocationType =
  | "showroom_car"
  | "showroom_scooter"
  | "service_car"
  | "service_car_partner"
  | "service_bus"
  | "service_gsm"
  | "service_scooter"
  | "charging_car"
  | "charging_scooter"
  | "battery_swap";

export type CatalogLocation = {
  slug: string;
  type: LocationType;
  name: string;
  address: string;
  provinceCode: string;
  wardCode?: string | null;
  lat: number;
  lng: number;
  phone: string | null;
  openHours: string | null;
};

const vehicles = (vehiclesFile.items as CatalogVehicle[])
  .filter((v) => v.active)
  .sort((a, b) => a.order - b.order);
const provinces = provincesFile.items as Province[];
const locations = locationsFile.items as CatalogLocation[];

export function getModels(filter: { type?: VehicleType; group?: VehicleGroup } = {}) {
  return vehicles.filter(
    (v) => (!filter.type || v.type === filter.type) && (!filter.group || v.group === filter.group),
  );
}

export function getModel(slug: string): CatalogVehicle | undefined {
  return vehicles.find((v) => v.slug === slug);
}

export function getProvinces(): Province[] {
  return provinces;
}

export function getLocations(
  filter: { type?: LocationType | LocationType[]; province?: string } = {},
): CatalogLocation[] {
  const types = filter.type ? new Set([filter.type].flat()) : null;
  return locations.filter(
    (l) =>
      (!types || types.has(l.type)) && (!filter.province || l.provinceCode === filter.province),
  );
}

/**
 * Giá xem trước ở bước 1 đặt cọc (SPEC §6.8): cùng công thức với API (services/pricing.py).
 * Chỉ để hiển thị; số tiền trong đơn luôn do API tính lại.
 */
export function previewPrice(
  model: CatalogVehicle,
  sel: { variant: string; exterior: string; battery?: "included" | "rental" },
): number | null {
  const variant = model.variants.find((v) => v.slug === sel.variant);
  const color = model.colors.find((c) => c.type === "exterior" && c.slug === sel.exterior);
  if (!variant || !color) return null;
  const battery = model.batteryOptions.find((b) => b.kind === (sel.battery ?? "included"));
  return variant.price + color.surcharge + (battery?.priceDelta ?? 0);
}

export type LocalizedName = { vi: string; en: string };
export type ServiceItem = { code: string; name: LocalizedName };
export type ServiceGroup = {
  code: string;
  name: LocalizedName;
  children: { code: string; name: LocalizedName; items: ServiceItem[] }[];
};

/** Khung giờ đặt lịch và cây dịch vụ (F-21, F-22). API kiểm tra lại mã gửi lên từ cùng file. */
export function getBookingConfig(): { timeslots: string[]; groups: ServiceGroup[] } {
  return { timeslots: servicesFile.timeslots, groups: servicesFile.groups };
}

/** Biểu phí lăn bánh (F-25) và gói vay (F-26): file danh mục cho công cụ dự toán chạy ở client */
export function getFeeConfig(): FeeConfig {
  return feesFile as FeeConfig;
}

export function getLoanConfig(): LoanConfig {
  return loansFile as LoanConfig;
}

export type SpecValue = string | number | boolean;
export type SpecRowDef = {
  key: string;
  kind: "price" | "range" | "number" | "text" | "enum" | "bool";
  unit?: string;
};
export type CarSpecs = {
  groups: { key: string; rows: SpecRowDef[] }[];
  /** slug xe -> { all, <phiên bản> } -> dòng -> giá trị */
  models: Record<string, Record<string, Record<string, SpecValue>>>;
};

/** Thông số so sánh ô tô (F-24) */
export function getCarSpecs(): CarSpecs {
  return carSpecsFile as CarSpecs;
}
