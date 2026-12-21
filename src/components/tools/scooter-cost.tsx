"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { BatteryCharging, Fuel, PiggyBank } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { formatNumber, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ScooterOption = {
  slug: string;
  name: string;
  price: number;
  image: string | null;
  rangeKm: number | null;
  /** Điện năng tiêu thụ ước tính, kWh/100 km */
  kwhPer100: number;
};

type Locale = "vi" | "en";
type Props = { models: ScooterOption[] };

const T = {
  vehicle: { vi: "Mẫu xe", en: "Model" },
  usage: { vi: "Nhu cầu sử dụng", en: "Usage" },
  kmDay: { vi: "Quãng đường mỗi ngày (km)", en: "Distance per day (km)" },
  prices: { vi: "Giá năng lượng", en: "Energy prices" },
  elec: { vi: "Giá điện (đ/kWh)", en: "Electricity (VND/kWh)" },
  petrol: { vi: "Giá xăng (đ/lít)", en: "Petrol (VND/litre)" },
  petrolUse: { vi: "Xe xăng tiêu hao (lít/100 km)", en: "Petrol use (l/100 km)" },
  elecUse: { vi: "Xe điện tiêu thụ (kWh/100 km)", en: "E-scooter use (kWh/100 km)" },
  battery: { vi: "Hình thức pin", en: "Battery" },
  own: { vi: "Mua pin", en: "Own battery" },
  rent: { vi: "Thuê pin", en: "Rent battery" },
  rentFee: { vi: "Phí thuê pin (đ/tháng)", en: "Rental fee (VND/month)" },
  result: { vi: "Chi phí mỗi tháng", en: "Monthly cost" },
  electric: { vi: "Xe máy điện", en: "E-scooter" },
  gas: { vi: "Xe xăng", en: "Petrol bike" },
  save: { vi: "Tiết kiệm", en: "You save" },
  perMonth: { vi: "/tháng", en: "/month" },
  perYear: { vi: "mỗi năm", en: "per year" },
  priceFrom: { vi: "Giá từ", en: "From" },
  range: { vi: "Quãng đường", en: "Range" },
  deposit: { vi: "Đặt cọc", en: "Reserve" },
  loan: { vi: "Dự toán trả góp", en: "Loan estimate" },
  note: {
    vi: "Kết quả mang tính tham khảo, tính theo 30 ngày/tháng.",
    en: "Estimates only, based on 30 days per month.",
  },
} satisfies Record<string, Record<Locale, string>>;

const DAYS = 30;

/** Đọc `?model=` rồi dựng công cụ với mẫu xe đó (trang bọc trong Suspense) */
export function ScooterCostFromParams(props: Props) {
  const params = useSearchParams();
  const slug = params.get("model");
  const initial = props.models.some((m) => m.slug === slug) ? slug! : undefined;
  return <ScooterCost key={initial ?? "default"} {...props} initial={initial} />;
}

/** Ô số có định dạng hàng nghìn */
function NumInput({
  id,
  value,
  onChange,
  locale,
  decimals = false,
}: {
  id: string;
  value: number;
  onChange: (n: number) => void;
  locale: Locale;
  decimals?: boolean;
}) {
  const [text, setText] = useState(() => formatNumber(value, locale, decimals ? 1 : 0));
  return (
    <Input
      id={id}
      inputMode={decimals ? "decimal" : "numeric"}
      autoComplete="off"
      value={text}
      onChange={(e) => {
        if (decimals) {
          const raw = e.target.value.replace(/[^\d.,]/g, "");
          setText(raw);
          onChange(Number(raw.replace(",", ".")) || 0);
        } else {
          const n = Number(e.target.value.replace(/\D/g, "")) || 0;
          setText(n ? formatNumber(n, locale) : "");
          onChange(n);
        }
      }}
    />
  );
}

/** Tính chi phí sử dụng xe máy điện so với xe xăng */
export function ScooterCost({ models, initial }: Props & { initial?: string }) {
  const locale = useLocale() as Locale;
  const id = useId();
  const vnd = (n: number) => formatVnd(Math.round(n), locale);
  const [slug, setSlug] = useState(initial ?? models[0]?.slug);
  const [km, setKm] = useState(30);
  const [elecPrice, setElecPrice] = useState(3000);
  const [petrolPrice, setPetrolPrice] = useState(23000);
  const [petrolUse, setPetrolUse] = useState(2);
  const [rent, setRent] = useState(false);
  const [rentFee, setRentFee] = useState(350000);

  const model = models.find((m) => m.slug === slug) ?? models[0];
  if (!model) return null;

  const monthlyKm = km * DAYS;
  const energy = (monthlyKm / 100) * model.kwhPer100 * elecPrice;
  const electric = energy + (rent ? rentFee : 0);
  const petrol = (monthlyKm / 100) * petrolUse * petrolPrice;
  const saving = petrol - electric;
  const max = Math.max(electric, petrol, 1);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="space-y-8">
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">{T.vehicle[locale]}</h2>
          <div className="grid items-center gap-4 rounded-lg bg-surface p-4 sm:grid-cols-[12rem_1fr] sm:p-6">
            <div className="relative aspect-[4/3] w-full">
              {model.image && (
                <Image
                  src={model.image}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 90vw, 192px"
                  className="object-contain"
                />
              )}
            </div>
            <div className="space-y-3">
              <Field htmlFor={`${id}-model`} label={T.vehicle[locale]}>
                <NativeSelect
                  id={`${id}-model`}
                  value={model.slug}
                  onChange={(e) => setSlug(e.target.value)}
                >
                  {models.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <div>
                  <dt className="inline text-muted">{T.priceFrom[locale]}: </dt>
                  <dd className="inline font-medium text-ink">{vnd(model.price)}</dd>
                </div>
                {model.rangeKm && (
                  <div>
                    <dt className="inline text-muted">{T.range[locale]}: </dt>
                    <dd className="inline font-medium text-ink">{model.rangeKm} km</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">{T.usage[locale]}</h2>
          <Field label={`${T.kmDay[locale]}: ${km} km`} htmlFor={`${id}-km`}>
            <input
              id={`${id}-km`}
              type="range"
              min={5}
              max={150}
              step={5}
              value={km}
              onChange={(e) => setKm(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-brand"
            />
            <div className="flex justify-between text-xs text-muted">
              <span>5 km</span>
              <span>150 km</span>
            </div>
          </Field>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">{T.prices[locale]}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={T.elec[locale]} htmlFor={`${id}-elec`}>
              <NumInput
                id={`${id}-elec`}
                value={elecPrice}
                onChange={setElecPrice}
                locale={locale}
              />
            </Field>
            <Field label={T.petrol[locale]} htmlFor={`${id}-petrol`}>
              <NumInput
                id={`${id}-petrol`}
                value={petrolPrice}
                onChange={setPetrolPrice}
                locale={locale}
              />
            </Field>
            <Field label={T.petrolUse[locale]} htmlFor={`${id}-puse`}>
              <NumInput
                id={`${id}-puse`}
                value={petrolUse}
                onChange={setPetrolUse}
                locale={locale}
                decimals
              />
            </Field>
            <Field label={T.elecUse[locale]} htmlFor={`${id}-euse`}>
              <Input
                id={`${id}-euse`}
                readOnly
                value={formatNumber(model.kwhPer100, locale, 1)}
                className="bg-surface"
              />
            </Field>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">{T.battery[locale]}</h2>
          <div
            role="radiogroup"
            aria-label={T.battery[locale]}
            className="inline-flex rounded-full bg-surface p-1"
          >
            {[false, true].map((r) => (
              <button
                key={String(r)}
                type="button"
                role="radio"
                aria-checked={rent === r}
                onClick={() => setRent(r)}
                className={cn(
                  "h-10 rounded-full px-6 text-sm font-medium transition-colors",
                  rent === r ? "bg-white text-brand shadow-sm" : "text-body hover:text-ink",
                )}
              >
                {r ? T.rent[locale] : T.own[locale]}
              </button>
            ))}
          </div>
          {rent && (
            <Field label={T.rentFee[locale]} htmlFor={`${id}-rent`} className="sm:max-w-xs">
              <NumInput id={`${id}-rent`} value={rentFee} onChange={setRentFee} locale={locale} />
            </Field>
          )}
        </section>
      </div>

      <aside className="lg:sticky lg:top-[calc(var(--spacing-header)+1.5rem)] lg:self-start">
        <div className="rounded-lg bg-white p-6 shadow-lg ring-1 ring-line">
          <h2 className="text-lg font-semibold text-ink">{T.result[locale]}</h2>
          <p className="text-xs text-muted">
            {formatNumber(monthlyKm, locale)} km{T.perMonth[locale]}
          </p>

          <div className="mt-6 space-y-5">
            {[
              {
                label: T.electric[locale],
                value: electric,
                icon: BatteryCharging,
                bar: "bg-brand",
              },
              { label: T.gas[locale], value: petrol, icon: Fuel, bar: "bg-line-strong" },
            ].map(({ label, value, icon: Icon, bar }) => (
              <div key={label}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 text-body">
                    <Icon className="size-4" aria-hidden />
                    {label}
                  </span>
                  <span className="font-semibold text-ink">{vnd(value)}</span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-surface">
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-500", bar)}
                    style={{ width: `${Math.max(2, (value / max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div
            className={cn(
              "mt-6 rounded-lg p-5",
              saving >= 0 ? "bg-brand-50 text-brand" : "bg-surface text-body",
            )}
            aria-live="polite"
          >
            <p className="flex items-center gap-2 text-sm font-medium">
              <PiggyBank className="size-5" aria-hidden />
              {T.save[locale]}
            </p>
            <p className="mt-1 text-3xl font-light">
              {vnd(saving)}
              <span className="text-base">{T.perMonth[locale]}</span>
            </p>
            <p className="mt-1 text-sm">
              ≈ {vnd(saving * 12)} {T.perYear[locale]}
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <Link
              href={`/dat-coc/xe-may-dien?model=${model.slug}`}
              className={cn(buttonVariants({ block: true }))}
            >
              {T.deposit[locale]}
            </Link>
            <Link
              href={`/du-toan/tra-gop?model=${model.slug}`}
              className={cn(buttonVariants({ variant: "outline", block: true }))}
            >
              {T.loan[locale]}
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted">{T.note[locale]}</p>
        </div>
      </aside>
    </div>
  );
}
