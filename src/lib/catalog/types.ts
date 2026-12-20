/**
 * Kiểu dữ liệu danh mục và hàm thuần, dùng được ở cả client lẫn server. Đọc dữ liệu thì dùng `@/lib/catalog`
 * (chỉ server).
 */
export type { FeeConfig, LoanConfig } from "@/lib/estimate";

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

export type LocalizedName = { vi: string; en: string };
export type ServiceItem = { code: string; name: LocalizedName };
export type ServiceGroup = {
  code: string;
  name: LocalizedName;
  children: { code: string; name: LocalizedName; items: ServiceItem[] }[];
};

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
