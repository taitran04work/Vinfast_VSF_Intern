"use client";

import { useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioItem } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import type { CatalogVehicle } from "@/lib/catalog/types";
import { loanSchedule, type LoanConfig } from "@/lib/estimate";
import { formatNumber, formatVnd } from "@/lib/format";
import type messages from "../../../messages/vi.json";
import { defaultSel, selPrice, VehicleFields, type VehicleSel } from "./vehicle-fields";

type PackageCode = keyof (typeof messages)["Tools"]["loan"]["packages"];

type Props = { models: CatalogVehicle[]; loans: LoanConfig };

/**
 * Đọc `?model=&variant=` (link từ trang dự toán lăn bánh) rồi dựng công cụ với lựa chọn đó.
 * Trang bọc trong Suspense với fallback là chính công cụ ở lựa chọn mặc định, nên HTML tĩnh vẫn
 * có đủ công cụ.
 */
export function LoanEstimatorFromParams(props: Props) {
  const params = useSearchParams();
  const model = props.models.find((m) => m.slug === params.get("model"));
  if (!model) return <LoanEstimator {...props} />;
  const sel = defaultSel(model);
  const variant = params.get("variant");
  if (variant && model.variants.some((v) => v.slug === variant)) sel.variant = variant;
  return <LoanEstimator key={`${sel.model}-${sel.variant}`} {...props} initial={sel} />;
}

/** Dự toán trả góp (F-26): lãi trên dư nợ giảm dần, có gói VinFast hỗ trợ lãi */
export function LoanEstimator({ models, loans, initial }: Props & { initial?: VehicleSel }) {
  const t = useTranslations("Tools");
  const locale = useLocale() as "vi" | "en";
  const vnd = (n: number) => formatVnd(n, locale);
  const pct = (n: number) => `${formatNumber(n, locale, 2)}%`;
  const id = useId();
  const [sel, setSel] = useState<VehicleSel>(() => initial ?? defaultSel(models[0]));
  const [priceMode, setPriceMode] = useState<"list" | "manual">("list");
  const [manual, setManual] = useState("");
  const [pkgCode, setPkgCode] = useState(loans.packages[0].code);
  const [bankCode, setBankCode] = useState(loans.banks[0].code);
  const [term, setTerm] = useState(60);
  const [down, setDown] = useState(loans.minDownPaymentPercent);

  const model = models.find((m) => m.slug === sel.model) ?? models[0];
  const listPrice = selPrice(models, sel);
  const manualPrice = Number(manual.replace(/\D/g, "")) || 0;
  const manualError =
    priceMode === "manual" && manual !== "" && (manualPrice <= 0 || manualPrice > listPrice)
      ? t("loan.manualPriceInvalid")
      : undefined;
  const price = priceMode === "manual" && manualPrice > 0 && !manualError ? manualPrice : listPrice;

  const packages = loans.packages.filter((p) =>
    p.types.includes(model.type === "car" ? "car" : "scooter"),
  );
  const pkg = packages.find((p) => p.code === pkgCode) ?? packages[0];
  const bank = loans.banks.find((b) => b.code === bankCode) ?? loans.banks[0];
  const terms = loans.terms.filter((m) => m <= pkg.maxTermMonths);
  const months = terms.includes(term) ? term : terms[terms.length - 1];
  const result = loanSchedule({ price, downPaymentPercent: down, termMonths: months, bank, pkg });
  const supported = pkg.customerRate !== undefined;
  const first = result.rows[0];

  return (
    <div className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="space-y-6">
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-ink">{t("onRoad.vehicle")}</h2>
            <VehicleFields models={models} value={sel} onChange={setSel} />
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-ink">{t("loan.priceBasis")}</h2>
            <RadioGroup
              value={priceMode}
              onValueChange={(v) => setPriceMode(v as "list" | "manual")}
              aria-label={t("loan.priceBasis")}
            >
              <label className="flex items-center gap-3 text-sm text-body">
                <RadioItem value="list" />
                {t("loan.listPrice")}: <span className="text-ink">{vnd(listPrice)}</span>
              </label>
              <label className="flex items-center gap-3 text-sm text-body">
                <RadioItem value="manual" />
                {t("loan.manualPrice")}
              </label>
            </RadioGroup>
            {priceMode === "manual" && (
              <Field
                label={t("loan.manualPriceLabel")}
                htmlFor={`${id}-manual`}
                hint={t("loan.manualPriceHint")}
                error={manualError}
                className="sm:max-w-sm"
              >
                <Input
                  id={`${id}-manual`}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={formatNumber(listPrice, locale)}
                  value={manual ? formatNumber(manualPrice, locale) : ""}
                  aria-invalid={!!manualError}
                  aria-describedby={`${id}-manual-msg`}
                  onChange={(e) => setManual(e.target.value.replace(/\D/g, ""))}
                />
              </Field>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-ink">{t("loan.loan")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("loan.package")} htmlFor={`${id}-pkg`}>
                <NativeSelect
                  id={`${id}-pkg`}
                  value={pkg.code}
                  onChange={(e) => setPkgCode(e.target.value)}
                >
                  {packages.map((p) => (
                    <option key={p.code} value={p.code}>
                      {t(`loan.packages.${p.code as PackageCode}`)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t("loan.bank")} htmlFor={`${id}-bank`}>
                <NativeSelect
                  id={`${id}-bank`}
                  value={bank.code}
                  onChange={(e) => setBankCode(e.target.value)}
                >
                  {loans.banks.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name} · {pct(b.rate)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t("loan.term")} htmlFor={`${id}-term`}>
                <NativeSelect
                  id={`${id}-term`}
                  value={months}
                  onChange={(e) => setTerm(Number(e.target.value))}
                >
                  {terms.map((m) => (
                    <option key={m} value={m}>
                      {t("loan.months", { count: m })}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field
                label={`${t("loan.downPayment")}: ${down}% · ${vnd(result.downPayment)}`}
                htmlFor={`${id}-down`}
              >
                <input
                  id={`${id}-down`}
                  type="range"
                  min={loans.minDownPaymentPercent}
                  max={loans.maxDownPaymentPercent}
                  step={loans.downPaymentStep}
                  value={down}
                  onChange={(e) => setDown(Number(e.target.value))}
                  className="h-12 w-full accent-brand"
                />
              </Field>
            </div>
            <p className="text-xs text-muted">
              {t("loan.rateNote", {
                rate: pct(bank.rate),
                fixed: bank.fixedMonths,
                floating: pct(bank.floatingRate),
              })}{" "}
              {supported &&
                t("loan.supportNote", {
                  rate: pct(pkg.customerRate ?? 0),
                  months: pkg.supportMonths ?? 0,
                })}
            </p>
          </section>
        </div>

        <aside
          aria-labelledby={`${id}-result`}
          className="h-fit rounded-sm border border-line bg-white p-5 lg:sticky lg:top-24"
        >
          <h2 id={`${id}-result`} className="text-lg font-semibold text-ink">
            {t("loan.result")}
          </h2>
          <dl className="mt-4 divide-y divide-line text-sm">
            <Line label={t("loan.loanPrice")} value={vnd(price)} />
            <Line
              label={t("loan.downPaymentAmount", { percent: down })}
              value={vnd(result.downPayment)}
            />
            <Line label={t("loan.loanAmount")} value={vnd(result.loanAmount)} strong />
            <Line label={t("loan.totalInterest")} value={vnd(result.totalInterest)} />
            {supported && (
              <Line
                label={t("loan.totalSupport")}
                value={vnd(-result.totalSupport)}
                className="text-success"
              />
            )}
            <Line label={t("loan.totalPayable")} value={vnd(result.totalPayable)} strong />
          </dl>
          <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-ink pt-3">
            <span className="font-semibold text-ink">{t("loan.firstPayment")}</span>
            <span className="text-xl font-semibold text-brand">{vnd(first.payment)}</span>
          </div>
          <p className="mt-3 text-xs text-muted">
            {t("loan.disclaimer", { date: loans.asOf.split("-").reverse().join("/") })}
          </p>
          <Button asChild size="sm" block className="mt-5">
            <Link
              href={`/dat-coc/${model.type === "car" ? "o-to" : "xe-may-dien"}?${new URLSearchParams({ model: sel.model, variant: sel.variant })}`}
            >
              {t("deposit")}
            </Link>
          </Button>
        </aside>
      </div>

      <section aria-labelledby={`${id}-schedule`}>
        <h2 id={`${id}-schedule`} className="text-lg font-semibold text-ink">
          {t("loan.schedule")}
        </h2>
        <p className="mt-1 text-sm text-muted">{t("loan.scheduleNote")}</p>
        <div className="mt-4 max-h-[32rem] overflow-auto rounded-sm border border-line">
          <table className="w-full min-w-[44rem] text-right text-sm tabular-nums">
            <thead className="sticky top-0 bg-surface text-xs text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-medium">
                  {t("loan.col.month")}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("loan.col.opening")}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("loan.col.principal")}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("loan.col.interest")}
                </th>
                {supported && (
                  <th scope="col" className="px-3 py-2 font-medium">
                    {t("loan.col.support")}
                  </th>
                )}
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("loan.col.payment")}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {t("loan.col.closing")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {result.rows.map((r) => (
                <tr key={r.month}>
                  <th scope="row" className="px-3 py-2 text-left font-normal text-body">
                    {r.month}
                    <span className="ml-1 text-xs text-muted">({pct(r.rate)})</span>
                  </th>
                  <td className="px-3 py-2">{formatNumber(r.opening, locale)}</td>
                  <td className="px-3 py-2">{formatNumber(r.principal, locale)}</td>
                  <td className="px-3 py-2">{formatNumber(r.interest, locale)}</td>
                  {supported && (
                    <td className="px-3 py-2 text-success">
                      {r.support ? `-${formatNumber(r.support, locale)}` : "0"}
                    </td>
                  )}
                  <td className="px-3 py-2 font-medium text-ink">
                    {formatNumber(r.payment, locale)}
                  </td>
                  <td className="px-3 py-2">{formatNumber(r.closing, locale)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="sticky bottom-0 bg-surface font-medium text-ink">
              <tr>
                <th scope="row" className="px-3 py-2 text-left">
                  {t("loan.col.total")}
                </th>
                <td className="px-3 py-2" />
                <td className="px-3 py-2">{formatNumber(result.loanAmount, locale)}</td>
                <td className="px-3 py-2">{formatNumber(result.totalInterest, locale)}</td>
                {supported && (
                  <td className="px-3 py-2 text-success">
                    -{formatNumber(result.totalSupport, locale)}
                  </td>
                )}
                <td className="px-3 py-2">{formatNumber(result.totalPayable, locale)}</td>
                <td className="px-3 py-2" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}

function Line({
  label,
  value,
  className,
  strong,
}: {
  label: string;
  value: string;
  className?: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-body">{label}</dt>
      <dd className={className ?? (strong ? "font-semibold text-ink" : "text-ink")}>{value}</dd>
    </div>
  );
}
