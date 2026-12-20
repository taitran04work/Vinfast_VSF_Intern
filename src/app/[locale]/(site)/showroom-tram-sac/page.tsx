import { use } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LocationFinder } from "@/components/locations/location-finder";
import { LOCATION_TYPES, type MapLocation } from "@/components/locations/types";
import type { AppLocale } from "@/i18n/routing";
import { getLocations, getProvinces, type CatalogLocation } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/showroom-tram-sac">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Locations" });
  return { title: t("metaTitle"), description: t("description") };
}

/**
 * Tìm showroom & trạm sạc (F-23). Danh mục địa điểm đọc lúc build từ data/catalog (cùng nguồn API
 * `GET /locations` seed vào DB), nên trang prerender tĩnh và lọc ngay trên trình duyệt, không chờ mạng.
 */
export default function Page({ params }: PageProps<"/[locale]/showroom-tram-sac">) {
  const locale = use(params).locale as AppLocale;
  setRequestLocale(locale);
  const t = use(getTranslations({ locale, namespace: "Locations" }));
  const provinces = getProvinces();
  // Sắp theo thứ tự tỉnh trong danh mục rồi theo thứ tự loại ở bộ lọc
  const provinceOrder = new Map(provinces.map((p, i) => [p.code, i]));
  const typeOrder = new Map(LOCATION_TYPES.map((type, i) => [type, i]));
  const rank = (l: CatalogLocation) =>
    (provinceOrder.get(l.provinceCode) ?? 99) * 100 + (typeOrder.get(l.type) ?? 0);
  const sorted = [...getLocations()].sort(
    (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "vi", { numeric: true }),
  );
  const locations: MapLocation[] = sorted.map((l) => ({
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
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:py-10">
      <h1 className="text-3xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-2 text-body">{t("description")}</p>
      <p className="mt-1 mb-6 text-xs text-muted">{t("dataNote")}</p>
      <LocationFinder locations={locations} provinces={provinces} />
    </main>
  );
}
