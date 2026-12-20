"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Clock, LocateFixed, MapPin, Navigation, Phone, Search } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { LocationType, Province } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { LocationMapLabels } from "./location-map";
import {
  directionsUrl,
  distanceKm,
  LOCATION_TYPES,
  TYPE_STYLE,
  type LatLng,
  type MapFocus,
  type MapLocation,
} from "./types";

const LocationMap = dynamic(() => import("./location-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-surface" />,
});

type View = "map" | "list";
type Locate = "idle" | "busy" | "error";

/** Chuẩn hoá để tìm không dấu: "đổi pin" khớp "Doi pin". */
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

/** Tìm showroom & trạm sạc (F-23): lọc tên, tỉnh, loại; danh sách bên trái, bản đồ bên phải. */
export function LocationFinder({
  locations,
  provinces,
}: {
  locations: MapLocation[];
  provinces: Province[];
}) {
  const t = useTranslations("Locations");
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("");
  const [types, setTypes] = useState<Set<LocationType>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus>({ kind: "all" });
  const [focusKey, setFocusKey] = useState(0);
  const [user, setUser] = useState<LatLng | null>(null);
  const [locate, setLocate] = useState<Locate>("idle");
  const [view, setView] = useState<View>("map");

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const haystack = useMemo(
    () => new Map(locations.map((l) => [l.slug, fold(`${l.name} ${l.address}`)])),
    [locations],
  );

  const items = useMemo(() => {
    // Mọi từ đều phải có mặt, không cần liền nhau: "doi pin da nang" khớp "Tủ đổi pin V-GREEN Đà Nẵng"
    const words = fold(query).split(/\s+/).filter(Boolean);
    const list = locations.filter(
      (l) =>
        (!province || l.provinceCode === province) &&
        (types.size === 0 || types.has(l.type)) &&
        words.every((w) => haystack.get(l.slug)!.includes(w)),
    );
    if (user) list.sort((a, b) => distanceKm(user, a) - distanceKm(user, b));
    return list;
  }, [locations, haystack, province, types, query, user]);

  const labels = useMemo<LocationMapLabels>(
    () => ({
      types: Object.fromEntries(LOCATION_TYPES.map((k) => [k, t(`types.${k}`)])) as Record<
        LocationType,
        string
      >,
      directions: t("directions"),
      region: t("mapLabel"),
    }),
    [t],
  );

  function moveTo(next: MapFocus) {
    setFocus(next);
    setFocusKey((k) => k + 1);
  }

  function changeProvince(code: string) {
    setProvince(code);
    setSelected(null);
    const p = provinces.find((x) => x.code === code);
    moveTo(p ? { kind: "province", province: p } : { kind: "all" });
  }

  function toggleType(type: LocationType, on: boolean) {
    setTypes((prev) => {
      const next = new Set(prev);
      if (on) next.add(type);
      else next.delete(type);
      return next;
    });
    setSelected(null);
  }

  function locateMe() {
    if (!("geolocation" in navigator)) {
      setLocate("error");
      return;
    }
    setLocate("busy");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const at = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUser(at);
        setLocate("idle");
        setView("map");
        moveTo({ kind: "user", at });
      },
      () => setLocate("error"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }

  function pick(slug: string) {
    setSelected(slug);
    setView("map");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <aside className="flex min-w-0 flex-col gap-5 lg:h-[calc(100dvh-10rem)] lg:min-h-[36rem] lg:overflow-y-auto lg:pr-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(null);
              // Gõ xong mới thu khung bản đồ vào kết quả, tránh bản đồ nhảy theo từng phím
              clearTimeout(searchTimer.current);
              searchTimer.current = setTimeout(() => moveTo({ kind: "all" }), 400);
            }}
            placeholder={t("searchPlaceholder")}
            aria-label={t("search")}
            className="pl-10"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="loc-province" className="text-sm font-medium text-ink">
            {t("province")}
          </label>
          <div className="relative">
            <select
              id="loc-province"
              value={province}
              onChange={(e) => changeProvince(e.target.value)}
              className="h-12 w-full appearance-none rounded-sm border border-line bg-white px-4 pr-10 text-base text-ink outline-none focus:border-brand"
            >
              <option value="">{t("allProvinces")}</option>
              {provinces.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </select>
            <MapPin className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted" />
          </div>
        </div>

        <fieldset>
          <div className="mb-2 flex items-center justify-between">
            <legend className="text-sm font-medium text-ink">{t("needs")}</legend>
            {types.size > 0 && (
              <button
                type="button"
                onClick={() => setTypes(new Set())}
                className="text-xs text-brand hover:underline"
              >
                {t("clearTypes")}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 lg:grid-cols-1">
            {LOCATION_TYPES.map((type) => (
              <div key={type} className="flex items-center gap-2.5">
                <Checkbox
                  id={`loc-type-${type}`}
                  checked={types.has(type)}
                  onCheckedChange={(v) => toggleType(type, v === true)}
                />
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: TYPE_STYLE[type].color }}
                />
                <label htmlFor={`loc-type-${type}`} className="text-sm text-body">
                  {t(`types.${type}`)}
                </label>
              </div>
            ))}
          </div>
        </fieldset>

        <div className="flex rounded-sm border border-line p-1 lg:hidden" role="tablist">
          {(["map", "list"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={cn(
                "h-9 flex-1 rounded-xs text-sm font-medium",
                view === v ? "bg-ink text-white" : "text-body",
              )}
            >
              {v === "map" ? t("viewMap") : t("viewList")}
            </button>
          ))}
        </div>

        <section aria-label={t("resultsLabel")} className={cn(view === "map" && "max-lg:hidden")}>
          <p className="mb-2 text-sm text-muted" aria-live="polite">
            {t("results", { count: items.length })}
          </p>
          {items.length === 0 ? (
            <p className="rounded-sm bg-surface p-4 text-sm text-body">{t("empty")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((l) => (
                <li key={l.slug}>
                  <div
                    className={cn(
                      "py-3 pl-3 transition-colors",
                      selected === l.slug &&
                        "bg-brand-50/60 shadow-[inset_3px_0_0_var(--color-brand)]",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => pick(l.slug)}
                      className="block w-full text-left"
                      aria-current={selected === l.slug || undefined}
                    >
                      <span
                        className="text-xs font-medium"
                        style={{ color: TYPE_STYLE[l.type].color }}
                      >
                        {t(`types.${l.type}`)}
                      </span>
                      <span className="mt-0.5 block font-semibold text-ink">{l.name}</span>
                      <span className="mt-1 block text-sm text-body">{l.address}</span>
                    </button>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      {l.openHours && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" aria-hidden />
                          {l.openHours}
                        </span>
                      )}
                      {l.phone && (
                        <a
                          href={`tel:${l.phone.replace(/\s/g, "")}`}
                          className="inline-flex items-center gap-1 hover:text-brand"
                        >
                          <Phone className="size-3.5" aria-hidden />
                          {l.phone}
                        </a>
                      )}
                      {user && <span>{t("distance", { km: distanceKm(user, l).toFixed(1) })}</span>}
                      <a
                        href={directionsUrl(l)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                      >
                        <Navigation className="size-3.5" aria-hidden />
                        {t("directions")}
                      </a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>

      <div
        className={cn(
          "relative isolate h-[70dvh] min-h-[24rem] overflow-hidden rounded-sm border border-line lg:h-[calc(100dvh-10rem)] lg:min-h-[36rem]",
          view === "list" && "max-lg:hidden",
        )}
      >
        <LocationMap
          items={items}
          selected={selected}
          onSelect={setSelected}
          focus={focus}
          focusKey={focusKey}
          user={user}
          visible={view === "map"}
          labels={labels}
        />
        <div className="absolute top-3 right-3 z-[1000] flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={locateMe}
            disabled={locate === "busy"}
            className="inline-flex h-10 items-center gap-2 rounded-sm bg-white px-3 text-sm font-medium text-ink shadow-md hover:text-brand disabled:opacity-60"
          >
            <LocateFixed
              className={cn("size-4", locate === "busy" && "animate-pulse")}
              aria-hidden
            />
            {locate === "busy" ? t("locating") : t("locate")}
          </button>
          {locate === "error" && (
            <p
              role="alert"
              className="max-w-56 rounded-sm bg-white px-3 py-2 text-xs text-danger shadow-md"
            >
              {t("locateError")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
