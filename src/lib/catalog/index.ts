/**
 * Đọc danh mục cho Server Component (SPEC §6.1). Chỉ dùng ở server; client import kiểu từ `./types`.
 *
 * Nguồn chuẩn là DB của API, admin sửa qua /admin (F-50):
 * - Xe, địa điểm, biểu phí, gói vay lấy từ `GET /api/v1/catalog` trong hàm "use cache" gắn tag `catalog`.
 *   Admin lưu xong thì gọi /api/revalidate, Next.js làm mới tag; lần xem tiếp theo có dữ liệu mới.
 * - Không gọi được API (lúc `next build` không có API, hoặc API đang lỗi): dùng data/catalog/*.json làm dữ liệu
 *   dự phòng và chỉ giữ 1 phút, nên sau khi deploy trang tự lấy lại dữ liệu từ API.
 * - Tỉnh/thành, thông số so sánh, cây dịch vụ admin không sửa: vẫn đọc thẳng từ JSON.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { EnergyConfig, FeeConfig, LoanConfig } from "@/lib/estimate";
import carSpecsFile from "../../../data/catalog/car-specs.json";
import energyFile from "../../../data/catalog/energy.json";
import feesFile from "../../../data/catalog/fees.json";
import loansFile from "../../../data/catalog/loans.json";
import locationsFile from "../../../data/catalog/locations.json";
import provincesFile from "../../../data/catalog/provinces.json";
import servicesFile from "../../../data/catalog/services.json";
import vehiclesFile from "../../../data/catalog/vehicles.json";
import type {
  CarSpecs,
  CatalogLocation,
  CatalogVehicle,
  LocationType,
  Province,
  ServiceGroup,
  VehicleGroup,
  VehicleType,
} from "./types";

export * from "./types";

/** Tag cache của danh mục; /api/revalidate làm mới tag này */
export const CATALOG_TAG = "catalog";

type CatalogData = {
  vehicles: CatalogVehicle[];
  locations: CatalogLocation[];
  fees: FeeConfig;
  loans: LoanConfig;
};

const apiUrl = () => `${process.env.API_INTERNAL_URL ?? "http://localhost:8000"}/api/v1/catalog`;

const FALLBACK: CatalogData = {
  vehicles: vehiclesFile.items as CatalogVehicle[],
  locations: locationsFile.items as CatalogLocation[],
  fees: feesFile as unknown as FeeConfig,
  loans: loansFile as unknown as LoanConfig,
};

async function loadCatalog(): Promise<CatalogData> {
  "use cache";
  cacheTag(CATALOG_TAG);
  try {
    const res = await fetch(apiUrl(), { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`GET /catalog ${res.status}`);
    const data = (await res.json()) as Partial<CatalogData>;
    if (!Array.isArray(data.vehicles) || !Array.isArray(data.locations)) {
      throw new Error("GET /catalog: dữ liệu không đúng dạng");
    }
    // Admin sửa thì tag được làm mới ngay; sửa thẳng trong DB thì chậm nhất 1 giờ
    cacheLife("hours");
    return {
      vehicles: data.vehicles,
      locations: data.locations,
      fees: data.fees ?? FALLBACK.fees,
      loans: data.loans ?? FALLBACK.loans,
    };
  } catch {
    cacheLife({ stale: 300, revalidate: 60, expire: 86_400 });
    return FALLBACK;
  }
}

async function activeVehicles(): Promise<CatalogVehicle[]> {
  const { vehicles } = await loadCatalog();
  return vehicles.filter((v) => v.active).sort((a, b) => a.order - b.order);
}

export async function getModels(
  filter: { type?: VehicleType; group?: VehicleGroup } = {},
): Promise<CatalogVehicle[]> {
  return (await activeVehicles()).filter(
    (v) => (!filter.type || v.type === filter.type) && (!filter.group || v.group === filter.group),
  );
}

export async function getModel(slug: string): Promise<CatalogVehicle | undefined> {
  return (await activeVehicles()).find((v) => v.slug === slug);
}

export async function getLocations(
  filter: { type?: LocationType | LocationType[]; province?: string } = {},
): Promise<CatalogLocation[]> {
  const types = filter.type ? new Set([filter.type].flat()) : null;
  return (await loadCatalog()).locations.filter(
    (l) =>
      (!types || types.has(l.type)) && (!filter.province || l.provinceCode === filter.province),
  );
}

/** Biểu phí lăn bánh (F-25) */
export async function getFeeConfig(): Promise<FeeConfig> {
  return (await loadCatalog()).fees;
}

/** Gói vay (F-26) */
export async function getLoanConfig(): Promise<LoanConfig> {
  return (await loadCatalog()).loans;
}

// --- Không sửa qua admin: đọc thẳng từ JSON ---

const provinces = provincesFile.items as Province[];

export function getProvinces(): Province[] {
  return provinces;
}

/** Khung giờ đặt lịch và cây dịch vụ (F-21, F-22). API kiểm tra lại mã gửi lên từ cùng file. */
export function getBookingConfig(): { timeslots: string[]; groups: ServiceGroup[] } {
  return { timeslots: servicesFile.timeslots, groups: servicesFile.groups };
}

/** Thông số so sánh ô tô (F-24) */
export function getCarSpecs(): CarSpecs {
  return carSpecsFile as CarSpecs;
}

/** Giá xăng, dầu, điện sạc cho khối so sánh nhiên liệu (F-13) */
export function getEnergyConfig(): EnergyConfig {
  return energyFile;
}

/**
 * Áp giá và trạng thái đang bán từ danh mục lên danh sách xe tĩnh (trang chủ, /o-to, /xe-may-dien): giá lấy
 * `basePrice`, xe bị ẩn thì bỏ. Xe admin thêm mới (chưa có trong danh sách tĩnh) được nối vào cuối.
 */
export async function withCatalog<T extends { price: number }>(
  items: T[],
  slugOf: (item: T) => string,
  extra?: { type: VehicleType; make: (v: CatalogVehicle) => T },
): Promise<T[]> {
  const vehicles = await activeVehicles();
  const bySlug = new Map(vehicles.map((v) => [v.slug, v]));
  const merged = items.flatMap((item) => {
    const v = bySlug.get(slugOf(item));
    return v ? [{ ...item, price: v.basePrice }] : [];
  });
  if (!extra) return merged;
  const known = new Set(items.map(slugOf));
  return [
    ...merged,
    ...vehicles.filter((v) => v.type === extra.type && !known.has(v.slug)).map(extra.make),
  ];
}
