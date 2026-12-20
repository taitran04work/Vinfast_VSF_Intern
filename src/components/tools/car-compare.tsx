"use client";

import { Fragment, useId, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Check, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import type { CarSpecs, CatalogVehicle, SpecRowDef, SpecValue } from "@/lib/catalog/types";
import { formatNumber, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type messages from "../../../messages/vi.json";

type Msg = (typeof messages)["Compare"];

type Column = { model: string; variant: string };
type Filter = "all" | "same" | "diff";
const FILTERS: Filter[] = ["all", "same", "diff"];
const EMPTY: Column = { model: "", variant: "" };

/** Giá trị thô của một dòng cho một cột; undefined là chưa có dữ liệu */
function rawValue(
  row: SpecRowDef,
  col: Column,
  cars: CatalogVehicle[],
  specs: CarSpecs,
): SpecValue | undefined {
  const car = cars.find((c) => c.slug === col.model);
  if (!car) return undefined;
  switch (row.key) {
    case "price":
      return car.variants.find((v) => v.slug === col.variant)?.price ?? car.basePrice;
    case "seats":
      return car.seats;
    case "segment":
      return car.segment ?? undefined;
    case "range":
      // Số km kèm chuẩn đo: "626 WLTP" khác "626 NEDC"
      return car.rangeKm ? `${car.rangeKm} ${car.rangeStandard ?? ""}`.trim() : undefined;
    case "batteryRental":
      return car.batteryOptions.some((b) => b.kind === "rental");
  }
  const own = specs.models[car.slug];
  return own?.[col.variant]?.[row.key] ?? own?.all?.[row.key];
}

/**
 * So sánh xe (F-24): 2–3 cột, mỗi cột chọn xe và phiên bản. Lọc Tất cả / Giống nhau / Khác nhau so
 * giá trị thô giữa các cột đã chọn xe; dòng mà mọi cột chưa có dữ liệu chỉ hiện ở "Tất cả".
 */
export function CarCompare({
  cars,
  specs,
  initial,
}: {
  cars: CatalogVehicle[];
  specs: CarSpecs;
  initial: string[];
}) {
  const t = useTranslations("Compare");
  const locale = useLocale() as "vi" | "en";
  const id = useId();
  const [cols, setCols] = useState<Column[]>(() =>
    [0, 1, 2].map((i) => {
      const car = cars.find((c) => c.slug === initial[i]);
      return car ? { model: car.slug, variant: car.variants[0]?.slug ?? "" } : EMPTY;
    }),
  );
  const [filter, setFilter] = useState<Filter>("all");
  const filled = cols.filter((c) => c.model);

  const setCol = (i: number, next: Column) =>
    setCols((cur) => cur.map((c, j) => (j === i ? next : c)));

  const display = (row: SpecRowDef, v: SpecValue | undefined) => {
    if (v === undefined) return <span className="text-subtle">{t("noData")}</span>;
    if (row.kind === "price") return formatVnd(v as number, locale);
    if (row.kind === "bool")
      return v ? (
        <Check className="mx-auto size-5 text-brand" aria-label={t("yes")} />
      ) : (
        <Minus className="mx-auto size-5 text-subtle" aria-label={t("no")} />
      );
    if (row.kind === "enum") return t(`enum.${row.key}.${v}` as never);
    if (row.kind === "range") {
      const [km, standard = ""] = String(v).split(" ");
      return `${formatNumber(Number(km), locale, 1)} km ${standard}`.trim();
    }
    const text = typeof v === "number" ? formatNumber(v, locale, 2) : String(v);
    return row.unit ? `${text} ${t(`unit.${row.unit as keyof Msg["unit"]}`)}` : text;
  };

  const groups = specs.groups
    .map((g) => ({
      key: g.key,
      rows: g.rows
        .map((row) => {
          const values = cols.map((c) => rawValue(row, c, cars, specs));
          const present = values.filter((_, i) => cols[i].model);
          const known = present.filter((v) => v !== undefined);
          const same =
            present.length > 1 && known.length === present.length && new Set(known).size === 1;
          return { row, values, same, empty: known.length === 0 };
        })
        .filter((r) =>
          filter === "all"
            ? true
            : !r.empty && filled.length > 1 && (filter === "same" ? r.same : !r.same),
        ),
    }))
    .filter((g) => g.rows.length > 0);

  return (
    <div>
      <div className="sticky top-header z-10 -mx-4 border-b border-line bg-white/95 px-4 pt-3 pb-4 backdrop-blur">
        <div className="grid grid-cols-3 gap-3 md:grid-cols-4">
          <div className="col-span-3 flex flex-wrap items-center gap-3 md:col-span-1 md:flex-col md:items-start">
            <span id={`${id}-filter`} className="text-sm font-medium text-ink">
              {t("filter")}
            </span>
            <div role="radiogroup" aria-labelledby={`${id}-filter`} className="flex gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={filter === f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-sm transition-colors",
                    filter === f
                      ? "border-brand bg-brand-50 text-brand"
                      : "border-line text-body hover:border-line-strong",
                  )}
                >
                  {t(`filters.${f}`)}
                </button>
              ))}
            </div>
          </div>
          {cols.map((col, i) => {
            const car = cars.find((c) => c.slug === col.model);
            return (
              <div key={i} className="min-w-0 space-y-2">
                <label htmlFor={`${id}-car-${i}`} className="sr-only">
                  {t("carN", { n: i + 1 })}
                </label>
                <NativeSelect
                  id={`${id}-car-${i}`}
                  value={col.model}
                  className="h-10 px-2 pr-8 text-xs sm:text-sm"
                  onChange={(e) => {
                    const next = cars.find((c) => c.slug === e.target.value);
                    setCol(
                      i,
                      next ? { model: next.slug, variant: next.variants[0]?.slug ?? "" } : EMPTY,
                    );
                  }}
                >
                  <option value="">{t("pickCar")}</option>
                  {cars.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </NativeSelect>
                <label htmlFor={`${id}-variant-${i}`} className="sr-only">
                  {t("variantN", { n: i + 1 })}
                </label>
                <NativeSelect
                  id={`${id}-variant-${i}`}
                  value={col.variant}
                  disabled={!car || car.variants.length < 2}
                  className="h-10 px-2 pr-8 text-xs sm:text-sm"
                  onChange={(e) => setCol(i, { ...col, variant: e.target.value })}
                >
                  {car ? (
                    car.variants.map((v) => (
                      <option key={v.slug} value={v.slug}>
                        {v.name}
                      </option>
                    ))
                  ) : (
                    <option value="">—</option>
                  )}
                </NativeSelect>
                {car?.image && (
                  <Image
                    src={car.image}
                    alt={car.name}
                    width={320}
                    height={180}
                    className="hidden aspect-video w-full object-contain sm:block"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {filled.length < 2 && filter !== "all" ? (
        <p className="py-10 text-center text-body">{t("needTwo")}</p>
      ) : groups.length === 0 ? (
        <p className="py-10 text-center text-body">{t("emptyFilter")}</p>
      ) : (
        <table className="mt-2 w-full text-sm">
          <caption className="sr-only">{t("caption")}</caption>
          {groups.map((g) => (
            <tbody key={g.key}>
              <tr>
                <th
                  colSpan={4}
                  scope="colgroup"
                  className="bg-surface px-3 py-2 text-left text-base font-semibold text-ink"
                >
                  {t(`groups.${g.key as keyof Msg["groups"]}`)}
                </th>
              </tr>
              {g.rows.map(({ row, values, same }) => (
                <Fragment key={row.key}>
                  {/* Mobile: nhãn nằm một dòng riêng phía trên ba giá trị */}
                  <tr className="md:hidden">
                    <th
                      colSpan={3}
                      scope="rowgroup"
                      className="px-3 pt-3 text-left text-xs font-medium text-muted"
                    >
                      {t(`rows.${row.key as keyof Msg["rows"]}`)}
                    </th>
                  </tr>
                  <tr
                    className={cn(
                      "border-b border-line",
                      !same && filled.length > 1 && "bg-brand-50/30",
                    )}
                  >
                    <th
                      scope="row"
                      className="hidden px-3 py-3 text-left font-normal text-body md:table-cell md:w-1/4"
                    >
                      {t(`rows.${row.key as keyof Msg["rows"]}`)}
                    </th>
                    {values.map((v, i) => (
                      <td key={i} className="w-1/3 px-2 py-2 text-center text-ink md:w-1/4 md:py-3">
                        {cols[i].model ? display(row, v) : null}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              ))}
            </tbody>
          ))}
        </table>
      )}

      <p className="mt-6 text-xs text-muted">{t("note")}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/du-toan/lan-banh">{t("toOnRoad")}</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/du-toan/tra-gop">{t("toLoan")}</Link>
        </Button>
      </div>
    </div>
  );
}
