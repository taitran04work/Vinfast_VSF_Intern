"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckboxField } from "@/components/ui/checkbox";
import { ChoiceGroup, ChoiceItem } from "@/components/ui/choice";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { fuelComparison, type EnergyConfig, type FuelKind } from "@/lib/estimate";
import { formatNumber, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

export type FuelVariant = {
  slug: string;
  name: string;
  /** kWh/100 km suy từ dung lượng pin và quãng đường công bố; null: chưa có số liệu */
  kwhPer100: number | null;
};

/** Mức giả định cho xe chưa công bố dung lượng pin */
const ASSUMED_KWH = 15;
const MAX_KM = 20_000;
const MAX_LITRES = 40;

/** Cùng cặp màu với biểu đồ trả góp (đã kiểm tra phân biệt được với người mù màu) */
const ELECTRIC = "bg-brand";
const FUEL = "bg-[#eb6834]";

/** "9,5" hoặc "9.5" -> 9.5 */
const decimal = (s: string) => Number(s.replace(",", ".")) || 0;

/** So sánh chi phí nhiên liệu xe xăng/dầu với tiền sạc xe điện (SPEC F-13, T-15) */
export function FuelComparison({
  name,
  variants,
  defaultLitres,
  energy,
}: {
  name: string;
  variants: FuelVariant[];
  defaultLitres: number;
  energy: EnergyConfig;
}) {
  const t = useTranslations("CarDetail.fuel");
  const tc = useTranslations("CarDetail");
  const locale = useLocale() as "vi" | "en";
  const id = useId();
  const vnd = (n: number) => formatVnd(n, locale);
  const dmy = (iso: string) => iso.split("-").reverse().join("/");
  const [variantSlug, setVariantSlug] = useState(variants[0]?.slug ?? "");
  const [km, setKm] = useState("1500");
  const [fuel, setFuel] = useState<FuelKind>("petrol");
  const [litres, setLitres] = useState(formatNumber(defaultLitres, locale, 1));
  const [free, setFree] = useState(true);

  const variant = variants.find((v) => v.slug === variantSlug) ?? variants[0];
  const kwh = variant?.kwhPer100 ?? ASSUMED_KWH;
  const r = fuelComparison(
    {
      kmPerMonth: Number(km) || 0,
      fuel,
      litresPer100: decimal(litres),
      kwhPer100: kwh,
      freeCharging: free,
    },
    energy,
  );
  const saving = r.total.fuel - r.total.electric;
  const max = Math.max(...r.byYear.flatMap((y) => [y.fuel, y.electric]), 1);
  const millions = (n: number) => formatNumber(n / 1_000_000, locale, 1);
  const fuelCar = t(`car.${fuel}`);
  const rows = [
    { key: "month", label: t("perMonth"), ...r.month },
    { key: "year", label: t("firstYear"), ...r.year! },
    { key: "total", label: t("fiveYears"), ...r.total },
  ];

  return (
    <div
      data-motion-skip
      className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-5 rounded-lg border border-line bg-white p-4 sm:p-6">
        {variants.length > 1 && (
          <Field label={tc("variant")} htmlFor={`${id}-variant`}>
            <NativeSelect
              id={`${id}-variant`}
              value={variant?.slug}
              onChange={(e) => setVariantSlug(e.target.value)}
            >
              {variants.map((v) => (
                <option key={v.slug} value={v.slug}>
                  {name} {v.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
        <Field label={t("km")} htmlFor={`${id}-km`}>
          <Input
            id={`${id}-km`}
            inputMode="numeric"
            autoComplete="off"
            value={km && formatNumber(Number(km), locale)}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "");
              setKm(digits && String(Math.min(MAX_KM, Number(digits))));
            }}
          />
        </Field>
        <div>
          <p id={`${id}-fuel`} className="mb-1.5 text-sm font-medium text-ink">
            {t("fuel")}
          </p>
          <ChoiceGroup
            value={fuel}
            onValueChange={(v) => setFuel(v as FuelKind)}
            aria-labelledby={`${id}-fuel`}
            className="grid grid-cols-2"
          >
            <ChoiceItem value="petrol">{t("petrol")}</ChoiceItem>
            <ChoiceItem value="diesel">{t("diesel")}</ChoiceItem>
          </ChoiceGroup>
        </div>
        <Field
          label={t("litres")}
          htmlFor={`${id}-litres`}
          hint={t("fuelPrice", { price: vnd(energy.fuels[fuel]) })}
        >
          <Input
            id={`${id}-litres`}
            inputMode="decimal"
            autoComplete="off"
            aria-describedby={`${id}-litres-msg`}
            value={litres}
            onChange={(e) => {
              const v = e.target.value;
              if (/^\d{0,2}([.,]\d?)?$/.test(v) && decimal(v) <= MAX_LITRES) setLitres(v);
            }}
          />
        </Field>
        <CheckboxField
          id={`${id}-free`}
          checked={free}
          onCheckedChange={(c) => setFree(c === true)}
          label={t("free", {
            until: dmy(energy.freeCharging.until),
            count: energy.freeCharging.sessionsPerMonth,
          })}
        />
      </div>

      <div className="rounded-lg border border-line bg-white p-4 sm:p-6">
        <p className="text-sm text-body">{t(saving >= 0 ? "saving" : "extra")}</p>
        <p aria-live="polite" className="mt-1 text-3xl font-semibold text-brand md:text-4xl">
          {vnd(Math.abs(saving))}
        </p>

        <figure className="mt-6">
          <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <span className="text-sm font-semibold text-ink">{t("chartTitle")}</span>
            <span className="flex flex-wrap gap-4 text-sm text-body">
              <Legend className={FUEL} label={fuelCar} />
              <Legend className={ELECTRIC} label={name} />
            </span>
          </figcaption>
          {/* Số liệu có nhãn trên từng cột và nằm trong bảng bên dưới */}
          <div aria-hidden className="mt-6">
            <div className="flex h-48 items-stretch gap-2 border-b border-line-strong sm:gap-6">
              {r.byYear.map((y, i) => (
                <div key={i} className="flex min-w-0 flex-1 items-end justify-center gap-0.5">
                  <Bar value={y.fuel} max={max} label={millions(y.fuel)} className={FUEL} />
                  <Bar
                    value={y.electric}
                    max={max}
                    label={millions(y.electric)}
                    className={ELECTRIC}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2 text-center text-xs text-muted sm:gap-6">
              {r.byYear.map((_, i) => (
                <span key={i} className="min-w-0 flex-1">
                  {t("year", { year: i + 1 })}
                </span>
              ))}
            </div>
          </div>
        </figure>

        <div
          role="region"
          aria-label={t("tableLabel")}
          tabIndex={0}
          className="mt-6 overflow-x-auto"
        >
          <table className="w-full text-right text-xs tabular-nums sm:text-sm">
            <caption className="sr-only">{t("tableLabel")}</caption>
            <thead className="text-xs text-muted">
              <tr className="border-b border-line">
                <td />
                <th scope="col" className="py-2 pl-2 font-medium sm:pl-3">
                  {fuelCar}
                </th>
                <th scope="col" className="py-2 pl-2 font-medium sm:pl-3">
                  {name}
                </th>
                <th scope="col" className="py-2 pl-2 font-medium sm:pl-3">
                  {t("diff")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} className="border-b border-line">
                  <th scope="row" className="py-3 text-left font-normal text-body">
                    {row.label}
                  </th>
                  <td className="py-3 pl-2 whitespace-nowrap text-ink sm:pl-3">{vnd(row.fuel)}</td>
                  <td className="py-3 pl-2 whitespace-nowrap text-ink sm:pl-3">
                    {vnd(row.electric)}
                  </td>
                  <td className="py-3 pl-2 font-semibold whitespace-nowrap text-ink sm:pl-3">
                    {vnd(row.fuel - row.electric)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          {free && r.freeMonths > 0 && `${t("afterFree", { price: vnd(r.paidMonth) })} `}
          {t(variant?.kwhPer100 ? "kwhNote" : "kwhAssumed", {
            kwh: formatNumber(kwh, locale, 1),
          })}{" "}
          {t("priceNote", { electricity: vnd(energy.electricity), date: dmy(energy.asOf) })}
        </p>
      </div>
    </div>
  );
}

function Bar({
  value,
  max,
  label,
  className,
}: {
  value: number;
  max: number;
  label: string;
  className: string;
}) {
  return (
    <div className="flex h-full max-w-9 min-w-0 flex-1 flex-col items-center justify-end">
      <span className="mb-1 text-[10px] text-ink tabular-nums sm:text-xs">{label}</span>
      <span
        className={cn(
          "w-full rounded-t-sm transition-[height] duration-300 motion-reduce:transition-none",
          className,
        )}
        style={{ height: `${(value / max) * 86}%` }}
      />
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={cn("size-3 rounded-xs", className)} />
      {label}
    </span>
  );
}
