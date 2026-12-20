import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getLocations, type LocationType } from "@/lib/catalog";
import { NetworkMapView } from "./network-map-view";
import type { MapLocation } from "./types";

const GROUPS: {
  key: "showrooms" | "workshops" | "chargers" | "batterySwap";
  types: LocationType[];
}[] = [
  { key: "showrooms", types: ["showroom_car", "showroom_scooter"] },
  {
    key: "workshops",
    types: ["service_car", "service_car_partner", "service_bus", "service_gsm", "service_scooter"],
  },
  { key: "chargers", types: ["charging_car", "charging_scooter"] },
  { key: "batterySwap", types: ["battery_swap"] },
];

/**
 * Mạng lưới toàn quốc ở trang giới thiệu: số liệu theo nhóm, bản đồ thu gọn và nút sang trang tìm
 * kiếm đầy đủ. Dùng trong MDX qua `<NetworkMap />` (đăng ký ở src/mdx-components.tsx).
 */
export async function NetworkMap() {
  const t = await getTranslations("Locations.network");
  const all = await getLocations();
  const locations: MapLocation[] = all.map((l) => ({
    slug: l.slug,
    type: l.type,
    name: l.name,
    address: l.address,
    provinceCode: l.provinceCode,
    lat: l.lat,
    lng: l.lng,
    phone: l.phone,
    openHours: l.openHours,
  }));
  const stats = [
    { label: t("provinces"), value: new Set(all.map((l) => l.provinceCode)).size },
    ...GROUPS.map((g) => ({
      label: t(g.key),
      value: all.filter((l) => g.types.includes(l.type)).length,
    })),
  ];
  return (
    <div className="mt-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex flex-col-reverse bg-white px-4 py-4 text-center first:col-span-2 sm:first:col-span-1"
          >
            <dt className="mt-1 text-xs text-muted">{s.label}</dt>
            <dd className="text-2xl font-semibold text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">
        {/* Bản đồ chỉ render ở trình duyệt: cần ranh giới Suspense phía server, không thì bước kiểm tra
            `instant` của Next (dev) báo lỗi cho cả trang nội dung */}
        <Suspense
          fallback={<div className="h-[22rem] animate-pulse rounded-sm bg-surface sm:h-[28rem]" />}
        >
          <NetworkMapView locations={locations} />
        </Suspense>
      </div>
      <p className="mt-2 text-xs text-muted">{t("note")}</p>
      <Link
        href="/showroom-tram-sac"
        className={buttonVariants({ variant: "outline", className: "mt-4" })}
      >
        {t("cta")}
        <ArrowRight aria-hidden />
      </Link>
    </div>
  );
}
