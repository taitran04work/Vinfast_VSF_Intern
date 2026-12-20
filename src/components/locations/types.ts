import type { CatalogLocation, LocationType, Province } from "@/lib/catalog/types";

/** Thứ tự các ô "Tìm theo nhu cầu" theo site gốc (SPEC F-23). */
export const LOCATION_TYPES: LocationType[] = [
  "showroom_car",
  "showroom_scooter",
  "service_car",
  "service_car_partner",
  "service_bus",
  "service_gsm",
  "service_scooter",
  "charging_car",
  "charging_scooter",
  "battery_swap",
];

type Glyph = "store" | "wrench" | "zap" | "battery";

/** Màu pin trên bản đồ và chấm màu trong danh sách: cùng nhóm thì cùng biểu tượng, khác màu. */
export const TYPE_STYLE: Record<LocationType, { color: string; glyph: Glyph }> = {
  showroom_car: { color: "#1464f4", glyph: "store" },
  showroom_scooter: { color: "#0891b2", glyph: "store" },
  service_car: { color: "#ea580c", glyph: "wrench" },
  service_car_partner: { color: "#d97706", glyph: "wrench" },
  service_bus: { color: "#92400e", glyph: "wrench" },
  service_gsm: { color: "#0d9488", glyph: "wrench" },
  service_scooter: { color: "#db2777", glyph: "wrench" },
  charging_car: { color: "#16a34a", glyph: "zap" },
  charging_scooter: { color: "#65a30d", glyph: "zap" },
  battery_swap: { color: "#7c3aed", glyph: "battery" },
};

/** Path SVG lấy từ lucide (ISC), dùng trong divIcon của Leaflet vốn chỉ nhận chuỗi HTML. */
export const GLYPH_SVG: Record<Glyph, string> = {
  store:
    '<path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/>',
  wrench:
    '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>',
  zap: '<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/>',
  battery:
    '<path d="m11 7-3 5h4l-3 5"/><path d="M14.856 6H16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.935"/><path d="M22 14v-4"/><path d="M5.14 18H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2.936"/>',
};

export type MapLocation = Pick<
  CatalogLocation,
  "slug" | "type" | "name" | "address" | "provinceCode" | "lat" | "lng" | "phone" | "openHours"
>;

export type LatLng = { lat: number; lng: number };

/** Khung nhìn cần chuyển tới: vừa mọi kết quả đang lọc ("all"), một tỉnh hoặc vị trí người dùng. */
export type MapFocus =
  { kind: "all" } | { kind: "province"; province: Province } | { kind: "user"; at: LatLng };

/** Điểm nhập từ OpenStreetMap (scripts/import-osm-locations.py) có slug `osm-*`; còn lại là dữ liệu minh hoạ. */
export const isOsm = (l: Pick<MapLocation, "slug">) => l.slug.startsWith("osm-");

export function directionsUrl(l: LatLng): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`;
}

/** Khoảng cách đường chim bay (km), đủ để sắp xếp "gần tôi nhất". */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
