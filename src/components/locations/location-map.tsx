"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import type { LocationType } from "@/lib/catalog/types";
import {
  directionsUrl,
  isOsm,
  GLYPH_SVG,
  TYPE_STYLE,
  type LatLng,
  type MapFocus,
  type MapLocation,
} from "./types";

export interface LocationMapLabels {
  types: Record<LocationType, string>;
  directions: string;
  region: string;
  source: { osm: string; demo: string };
}

interface Props {
  items: MapLocation[];
  selected: string | null;
  onSelect: (slug: string) => void;
  focus: MapFocus;
  /** Tăng mỗi lần cần chuyển khung nhìn (đổi tỉnh, định vị), kể cả khi `focus` giống lần trước */
  focusKey: number;
  user: LatLng | null;
  /** Bản đồ vừa hiện lại sau khi bị ẩn (mobile chuyển tab): Leaflet cần đo lại kích thước */
  visible: boolean;
  labels: LocationMapLabels;
  /** Tắt khi bản đồ nằm giữa trang dài (trang giới thiệu): cuộn trang không bị bản đồ bắt mất */
  scrollWheelZoom?: boolean;
}

const VIETNAM: L.LatLngBoundsExpression = [
  [8.4, 102.1],
  [23.4, 109.5],
];

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function pinIcon(type: LocationType): L.DivIcon {
  const { color, glyph } = TYPE_STYLE[type];
  return L.divIcon({
    className: "",
    iconSize: [32, 40],
    iconAnchor: [16, 38],
    popupAnchor: [0, -34],
    html: `<span style="--pin:${color}" class="relative grid size-8 place-items-center rounded-full border-2 border-white bg-(--pin) text-white shadow-md after:absolute after:top-full after:left-1/2 after:-mt-1 after:size-2.5 after:-translate-x-1/2 after:rotate-45 after:bg-(--pin)"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="relative z-10">${GLYPH_SVG[glyph]}</svg></span>`,
  });
}

function clusterIcon(cluster: L.MarkerCluster): L.DivIcon {
  const n = cluster.getChildCount();
  const size = n < 10 ? 36 : n < 50 ? 42 : 50;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    html: `<span class="grid size-full place-items-center rounded-full bg-brand/90 text-sm font-semibold text-white shadow-md ring-4 ring-brand/25">${n}</span>`,
  });
}

function popupHtml(l: MapLocation, labels: LocationMapLabels): string {
  const lines = [
    `<div class="text-xs font-medium" style="color:${TYPE_STYLE[l.type].color}">${escape(labels.types[l.type])} <span class="font-normal text-muted">· ${escape(isOsm(l) ? labels.source.osm : labels.source.demo)}</span></div>`,
    `<div class="mt-0.5 text-sm font-semibold text-ink">${escape(l.name)}</div>`,
    `<div class="mt-1 text-xs text-body">${escape(l.address)}</div>`,
  ];
  if (l.openHours) lines.push(`<div class="mt-1 text-xs text-muted">${escape(l.openHours)}</div>`);
  if (l.phone) lines.push(`<div class="text-xs text-muted">${escape(l.phone)}</div>`);
  lines.push(
    `<a class="mt-2 inline-block text-xs font-medium text-brand! hover:underline" href="${directionsUrl(l)}" target="_blank" rel="noopener noreferrer">${escape(labels.directions)} →</a>`,
  );
  return `<div class="min-w-48">${lines.join("")}</div>`;
}

/**
 * Bản đồ Leaflet + OpenStreetMap (F-23): marker gom cụm, icon theo loại, popup, vị trí người dùng.
 * Leaflet đọc `window` khi import nên component này chỉ được nạp bằng `next/dynamic` với `ssr: false`.
 */
export default function LocationMap({
  items,
  selected,
  onSelect,
  focus,
  focusKey,
  user,
  visible,
  labels,
  scrollWheelZoom = true,
}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const cluster = useRef<L.MarkerClusterGroup | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const userMarker = useRef<L.CircleMarker | null>(null);
  const onSelectRef = useRef(onSelect);
  const labelsRef = useRef(labels);
  const itemsRef = useRef(items);
  const pending = useRef<string | null>(null);
  const wheelZoom = useRef(scrollWheelZoom);

  useEffect(() => {
    onSelectRef.current = onSelect;
    labelsRef.current = labels;
  });

  // Tạo bản đồ một lần. markercluster gắn vào biến toàn cục L nên nạp sau khi Leaflet đã có.
  useEffect(() => {
    if (!el.current) return;
    const placed = markers.current;
    const m = L.map(el.current, { zoomSnap: 0.5, scrollWheelZoom: wheelZoom.current });
    m.fitBounds(VIETNAM);
    m.getContainer().setAttribute("aria-label", labelsRef.current.region);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      // Ghi công cho cả nền bản đồ lẫn dữ liệu trạm sạc lấy từ OSM (ODbL)
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    map.current = m;
    let cancelled = false;
    (window as unknown as { L: typeof L }).L = L;
    import("leaflet.markercluster").then(() => {
      if (cancelled) return;
      cluster.current = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 48,
        iconCreateFunction: clusterIcon,
      }).addTo(m);
      renderMarkers();
      if (pending.current) select(pending.current);
    });
    return () => {
      cancelled = true;
      m.remove();
      map.current = null;
      cluster.current = null;
      placed.clear();
    };
  }, []);

  function renderMarkers() {
    const group = cluster.current;
    if (!group) return;
    group.clearLayers();
    markers.current.clear();
    const layer = itemsRef.current.map((l) => {
      const marker = L.marker([l.lat, l.lng], {
        icon: pinIcon(l.type),
        title: l.name,
        alt: l.name,
      });
      marker.bindPopup(popupHtml(l, labelsRef.current), { closeButton: true });
      marker.on("click", () => onSelectRef.current(l.slug));
      markers.current.set(l.slug, marker);
      return marker;
    });
    group.addLayers(layer);
  }

  function select(slug: string) {
    const marker = markers.current.get(slug);
    if (!marker || !cluster.current) {
      pending.current = slug;
      return;
    }
    pending.current = null;
    cluster.current.zoomToShowLayer(marker, () => marker.openPopup());
  }

  useEffect(() => {
    itemsRef.current = items;
    renderMarkers();
  }, [items]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (focus.kind === "user") {
      m.flyTo([focus.at.lat, focus.at.lng], 13, { duration: 0.8 });
      return;
    }
    const pts = itemsRef.current
      .filter((l) => focus.kind === "all" || l.provinceCode === focus.province.code)
      .map((l) => L.latLng(l.lat, l.lng));
    if (pts.length >= 2)
      m.flyToBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 13, duration: 0.8 });
    else if (focus.kind === "province")
      m.flyTo([focus.province.lat, focus.province.lng], pts.length ? 13 : 10, { duration: 0.8 });
    else m.flyToBounds(VIETNAM, { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chuyển khung nhìn khi focusKey đổi
  }, [focusKey]);

  useEffect(() => {
    if (selected) select(selected);
  }, [selected]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    userMarker.current?.remove();
    userMarker.current = user
      ? L.circleMarker([user.lat, user.lng], {
          radius: 8,
          color: "#ffffff",
          weight: 3,
          fillColor: "#1464f4",
          fillOpacity: 1,
        }).addTo(m)
      : null;
  }, [user]);

  useEffect(() => {
    if (visible) map.current?.invalidateSize();
  }, [visible]);

  return <div ref={el} className="size-full" />;
}
