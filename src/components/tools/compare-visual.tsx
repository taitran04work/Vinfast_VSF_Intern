"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Box, ImageIcon } from "lucide-react";
import { VehicleViewer } from "@/components/three/vehicle-viewer";
import { vehicles3D } from "@/data/vehicles-3d";
import { Link } from "@/i18n/navigation";
import type { CarSpecs, CatalogVehicle } from "@/lib/catalog/types";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

type Picked = { car: CatalogVehicle; variant: string } | null;

/** "4.238 x 1.820 x 1.594" -> [4238, 1820, 1594] */
function parseLwh(raw: unknown): [number, number, number] | null {
  if (typeof raw !== "string") return null;
  const parts = raw.split("x").map((p) => Number(p.replace(/[^\d]/g, "")));
  return parts.length === 3 && parts.every((n) => n > 0)
    ? (parts as [number, number, number])
    : null;
}

/**
 * Khối "So sánh trực quan" của trang So sánh xe: mỗi cột một trình xem 3D (xoay, đổi màu) hoặc ảnh,
 * và biểu đồ Dài / Rộng / Cao theo đúng tỉ lệ giữa các xe đã chọn.
 */
export function CompareVisual({ picked, specs }: { picked: Picked[]; specs: CarSpecs }) {
  const t = useTranslations("Compare.visual");
  const [mode, setMode] = useState<"3d" | "photo">("3d");

  const dims = picked.map((p) => {
    if (!p) return null;
    const own = specs.models[p.car.slug];
    return parseLwh(own?.[p.variant]?.lwh ?? own?.all?.lwh);
  });
  const known = dims.filter((d): d is [number, number, number] => !!d);

  return (
    <section aria-labelledby="compare-visual-title" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="compare-visual-title"
            className="text-2xl font-light tracking-[-0.02em] text-ink md:text-3xl"
          >
            {t("visualTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("visualHint")}</p>
        </div>
        <div role="radiogroup" className="inline-flex rounded-full bg-surface p-1">
          {(
            [
              ["3d", Box, t("view3d")],
              ["photo", ImageIcon, t("viewPhoto")],
            ] as const
          ).map(([value, Icon, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm transition-colors",
                mode === value ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink",
              )}
            >
              <Icon aria-hidden className="size-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {picked.map((p, i) =>
          p ? <VisualCard key={`${i}-${p.car.slug}`} car={p.car} mode={mode} /> : <Empty key={i} />,
        )}
      </div>

      {known.length > 0 && <SizeChart picked={picked} dims={dims} />}
    </section>
  );
}

function VisualCard({ car, mode }: { car: CatalogVehicle; mode: "3d" | "photo" }) {
  const t = useTranslations("Compare.visual");
  // Ô so sánh nhỏ: bỏ các điểm tính năng (hotspot) cho hình gọn, chỉ giữ xoay / phóng to / đổi màu
  const vehicle = useMemo(() => {
    const v = vehicles3D[car.slug];
    return v ? { ...v, hotspots: [] } : undefined;
  }, [car.slug]);
  const [colorId, setColorId] = useState(vehicle?.colors[0]?.id ?? "");
  const show3d = mode === "3d" && vehicle;

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
      <div className="relative bg-linear-to-b from-surface-2 to-white">
        {show3d ? (
          <VehicleViewer
            vehicle={vehicle}
            colorId={colorId}
            className="aspect-[4/3]"
            sizes="(min-width: 768px) 33vw, 100vw"
          />
        ) : (
          <div className="relative aspect-[4/3]">
            {car.image && (
              <Image
                src={car.image}
                alt={car.name}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-contain p-4"
              />
            )}
            {mode === "3d" && !vehicle && (
              <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs text-muted">
                {t("no3d")}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg font-semibold text-ink">{car.name}</p>
          <Link
            href={`/o-to/${car.slug}`}
            className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
          >
            {t("details")}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        {show3d && vehicle.colors.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            {vehicle.colors.map((c) => (
              <button
                key={c.id}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={c.id === colorId}
                onClick={() => setColorId(c.id)}
                style={{ background: c.swatch }}
                className={cn(
                  "size-7 rounded-full border border-black/10 transition-shadow",
                  c.id === colorId && "ring-2 ring-brand ring-offset-2",
                )}
              />
            ))}
            <span className="ml-1 text-xs text-muted">
              {vehicle.colors.find((c) => c.id === colorId)?.name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function Empty() {
  return (
    <div className="hidden aspect-[4/3] items-center justify-center rounded-lg border border-dashed border-line-strong text-sm text-muted md:flex">
      —
    </div>
  );
}

const BAR_COLORS = ["bg-brand", "bg-navy", "bg-[#7aa7f8]"];

/** Biểu đồ Dài / Rộng / Cao: thanh dài theo tỉ lệ với xe lớn nhất của từng chiều */
function SizeChart({
  picked,
  dims,
}: {
  picked: Picked[];
  dims: ([number, number, number] | null)[];
}) {
  const t = useTranslations("Compare.visual");
  const locale = useLocale() as "vi" | "en";
  const labels = [t("length"), t("width"), t("height")];

  return (
    <div className="mt-6 rounded-lg border border-line bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-ink">{t("sizeTitle")}</h3>
        <ul className="flex flex-wrap gap-4 text-sm text-body">
          {picked.map((p, i) =>
            p && dims[i] ? (
              <li key={i} className="inline-flex items-center gap-2">
                <span aria-hidden className={cn("size-3 rounded-full", BAR_COLORS[i])} />
                {p.car.name}
              </li>
            ) : null,
          )}
        </ul>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-3 md:gap-8">
        {labels.map((label, axis) => {
          const max = Math.max(...dims.map((d) => d?.[axis] ?? 0));
          return (
            <div key={label}>
              <p className="text-sm font-medium text-muted">{label}</p>
              <div className="mt-2 flex flex-col gap-2">
                {dims.map((d, i) =>
                  d && picked[i] ? (
                    <div key={i} className="flex items-center gap-3">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface">
                        <div
                          className={cn(
                            "h-full rounded-full transition-[width] duration-700 ease-(--ease-out-soft)",
                            BAR_COLORS[i],
                          )}
                          // Bắt đầu từ 55% để chênh lệch vài trăm mm vẫn nhìn ra
                          style={{
                            width: `${Math.max(12, 55 + 45 * ((d[axis] - max * 0.7) / (max * 0.3)))}%`,
                          }}
                        />
                      </div>
                      <span className="w-20 shrink-0 text-right text-sm text-ink tabular-nums">
                        {formatNumber(d[axis], locale)} mm
                      </span>
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
