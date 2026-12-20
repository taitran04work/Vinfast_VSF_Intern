"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type { LocationType } from "@/lib/catalog/types";
import type { LocationMapLabels } from "./location-map";
import { LOCATION_TYPES } from "./types";

/** Leaflet đọc `window` khi import: chỉ nạp ở trình duyệt, tách bundle riêng. */
export const LocationMap = dynamic(() => import("./location-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-surface" />,
});

/** Nhãn loại địa điểm và chữ trong popup, dùng chung cho trang tìm kiếm và bản đồ ở trang giới thiệu. */
export function useMapLabels(): LocationMapLabels {
  const t = useTranslations("Locations");
  return useMemo(
    () => ({
      types: Object.fromEntries(LOCATION_TYPES.map((k) => [k, t(`types.${k}`)])) as Record<
        LocationType,
        string
      >,
      directions: t("directions"),
      region: t("mapLabel"),
      source: { osm: t("source.osm"), demo: t("source.demo") },
    }),
    [t],
  );
}
