"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadioCard, RadioGroup } from "@/components/ui/checkbox";
import { ChoiceGroup, ChoiceItem } from "@/components/ui/choice";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { StepCard } from "@/components/ui/step-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import type { CatalogVehicle } from "@/lib/catalog/types";
import { loanByYear, loanSchedule, type LoanConfig, type LoanYear } from "@/lib/estimate";
import { formatNumber, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type messages from "../../../messages/vi.json";
import { LoanChart } from "./loan-chart";
import { defaultSel, selPrice, VehicleFields, type VehicleSel } from "./vehicle-fields";

type PackageCode = keyof (typeof messages)["Tools"]["loan"]["packages"];

type Props = { models: CatalogVehicle[]; loans: LoanConfig };

/** Trần lãi suất tự chỉnh, %/năm */
const MAX_RATE = 20;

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
  /** Lãi suất tự chỉnh (%/năm); null = theo ngân hàng đang chọn */
  const [customRate, setCustomRate] = useState<number | null>(null);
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
  const listedBank = loans.banks.find((b) => b.code === bankCode) ?? loans.banks[0];
  const bank = { ...listedBank, rate: customRate ?? listedBank.rate };
  const stepRate = (dir: 1 | -1) =>
    setCustomRate(Math.min(MAX_RATE, Math.max(0, Math.round(bank.rate * 10 + dir) / 10)));
  const terms = loans.terms.filter((m) => m <= pkg.maxTermMonths);
  const months = terms.includes(term) ? term : terms[terms.length - 1];
  const result = loanSchedule({ price, downPaymentPercent: down, termMonths: months, bank, pkg });
  const supported = pkg.customerRate != null;
  const first = result.rows[0];

  const highest = result.rows.reduce((m, r) => (r.payment > m.payment ? r : m), first);
  const last = result.rows[result.rows.length - 1];
  const years = loanByYear(result.rows);

  // Lịch trả nợ: xem theo năm, hoặc 12 tháng của một năm vay
  const [view, setView] = useState("year");
  const [pickedYear, setPickedYear] = useState(1);
  const year = Math.min(pickedYear, years.length); // rút ngắn thời gian vay thì về năm cuối
  const monthRows = result.rows.slice((year - 1) * 12, year * 12);
  const stepDown = (dir: 1 | -1) =>
    setDown((d) =>
      Math.min(
        loans.maxDownPaymentPercent,
        Math.max(loans.minDownPaymentPercent, d + dir * loans.downPaymentStep),
      ),
    );
  const presets = [20, 30, 40, 50, 60, 70, 80, 90].filter(
    (p) => p >= loans.minDownPaymentPercent && p <= loans.maxDownPaymentPercent,
  );
  const depositHref = `/dat-coc/${model.type === "car" ? "o-to" : "xe-may-dien"}?${new URLSearchParams({ model: sel.model, variant: sel.variant })}`;

  // Thanh kết quả ở đáy (mobile) chỉ hiện khi khối kết quả chưa nằm trong màn hình
  const resultRef = useRef<HTMLElement>(null);
  const [resultSeen, setResultSeen] = useState(true);
  useEffect(() => {
    const el = resultRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) =>
      setResultSeen(e!.isIntersecting || e!.boundingClientRect.top < 0),
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <StepCard step={1} id={`${id}-vehicle`} title={t("onRoad.vehicle")}>
            <div className="grid items-start gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
              <div className="flex flex-col justify-center rounded-lg bg-surface-2 p-4 text-center">
                <div className="relative mx-auto aspect-[16/10] w-full max-w-72">
                  {model.image && (
                    <Image
                      key={model.slug}
                      src={model.image}
                      alt={model.name}
                      fill
                      priority
                      sizes="288px"
                      className="object-contain"
                    />
                  )}
                </div>
                <p className="mt-3 text-lg font-semibold text-ink">{model.name}</p>
                <p className="text-sm text-body tabular-nums">{vnd(listPrice)}</p>
              </div>
              <VehicleFields models={models} value={sel} onChange={setSel} />
            </div>

            <h3 className="mt-6 mb-3 text-sm font-medium text-ink">{t("loan.priceBasis")}</h3>
            <RadioGroup
              value={priceMode}
              onValueChange={(v) => setPriceMode(v as "list" | "manual")}
              aria-label={t("loan.priceBasis")}
              className="sm:grid-cols-2"
            >
              <RadioCard value="list" className="text-sm text-ink">
                {t("loan.listPrice")}
              </RadioCard>
              <RadioCard value="manual" className="text-sm text-ink">
                {t("loan.manualPrice")}
              </RadioCard>
            </RadioGroup>
            {priceMode === "manual" && (
              <Field
                label={t("loan.manualPriceLabel")}
                htmlFor={`${id}-manual`}
                hint={t("loan.manualPriceHint")}
                error={manualError}
                className="mt-4 sm:max-w-sm"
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
          </StepCard>

          <StepCard step={2} id={`${id}-loan`} title={t("loan.loan")}>
            <div className="space-y-7">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <label htmlFor={`${id}-down`} className="text-sm font-medium text-ink">
                    {t("loan.downPayment")}
                  </label>
                  <output htmlFor={`${id}-down`} className="text-ink tabular-nums">
                    <span className="text-2xl font-semibold">{down}%</span>
                    <span className="ml-2 text-sm text-body">{vnd(result.downPayment)}</span>
                  </output>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <Button
                    variant="secondary"
                    size="icon"
                    className="size-11 shrink-0"
                    aria-label={t("loan.decreaseDown")}
                    disabled={down <= loans.minDownPaymentPercent}
                    onClick={() => stepDown(-1)}
                  >
                    <Minus aria-hidden />
                  </Button>
                  <input
                    id={`${id}-down`}
                    type="range"
                    min={loans.minDownPaymentPercent}
                    max={loans.maxDownPaymentPercent}
                    step={loans.downPaymentStep}
                    value={down}
                    aria-valuetext={`${down}%, ${vnd(result.downPayment)}`}
                    onChange={(e) => setDown(Number(e.target.value))}
                    className="h-11 w-full min-w-0 cursor-pointer accent-brand"
                  />
                  <Button
                    variant="secondary"
                    size="icon"
                    className="size-11 shrink-0"
                    aria-label={t("loan.increaseDown")}
                    disabled={down >= loans.maxDownPaymentPercent}
                    onClick={() => stepDown(1)}
                  >
                    <Plus aria-hidden />
                  </Button>
                </div>
                <ChoiceGroup
                  value={String(down)}
                  onValueChange={(v) => setDown(Number(v))}
                  aria-label={t("loan.downPayment")}
                  className="mt-3 grid grid-cols-4 sm:grid-cols-8"
                >
                  {presets.map((p) => (
                    <ChoiceItem key={p} value={String(p)} className="px-1">
                      {p}%
                    </ChoiceItem>
                  ))}
                </ChoiceGroup>
              </div>

              <div>
                <h3 id={`${id}-term`} className="mb-3 text-sm font-medium text-ink">
                  {t("loan.term")}
                </h3>
                <ChoiceGroup
                  value={String(months)}
                  onValueChange={(v) => setTerm(Number(v))}
                  aria-labelledby={`${id}-term`}
                  className="grid grid-cols-4 sm:grid-cols-8"
                >
                  {terms.map((m) => (
                    <ChoiceItem key={m} value={String(m)} className="px-1">
                      {m % 12 === 0
                        ? t("loan.years", { count: m / 12 })
                        : t("loan.months", { count: m })}
                    </ChoiceItem>
                  ))}
                </ChoiceGroup>
              </div>

              {packages.length > 1 && (
                <div>
                  <h3 id={`${id}-pkg`} className="mb-3 text-sm font-medium text-ink">
                    {t("loan.package")}
                  </h3>
                  <RadioGroup
                    value={pkg.code}
                    onValueChange={setPkgCode}
                    aria-labelledby={`${id}-pkg`}
                    className="sm:grid-cols-2"
                  >
                    {packages.map((p) => (
                      <RadioCard key={p.code} value={p.code}>
                        <span className="block text-sm font-semibold text-ink">
                          {t(`loan.packages.${p.code as PackageCode}`)}
                        </span>
                        <span className="mt-0.5 block text-xs text-body">
                          {p.customerRate != null
                            ? t("loan.packageHint.vinfastSupport", {
                                rate: pct(p.customerRate),
                                months: p.supportMonths ?? 0,
                              })
                            : t("loan.packageHint.standard")}
                        </span>
                      </RadioCard>
                    ))}
                  </RadioGroup>
                </div>
              )}

              <div>
                <h3 id={`${id}-bank`} className="mb-3 text-sm font-medium text-ink">
                  {t("loan.bank")}
                </h3>
                <RadioGroup
                  value={bank.code}
                  onValueChange={(code) => {
                    setBankCode(code);
                    setCustomRate(null);
                  }}
                  aria-labelledby={`${id}-bank`}
                  className="sm:grid-cols-2"
                >
                  {loans.banks.map((b) => (
                    <RadioCard key={b.code} value={b.code} className="py-3">
                      <span className="flex items-baseline justify-between gap-2 text-ink">
                        <span className="text-sm font-semibold">{b.name}</span>
                        <span className="font-semibold tabular-nums">{pct(b.rate)}</span>
                      </span>
                      <span className="mt-0.5 block text-xs text-body">
                        {t("loan.fixedFor", { months: b.fixedMonths, rate: pct(b.floatingRate) })}
                      </span>
                    </RadioCard>
                  ))}
                </RadioGroup>
              </div>

              <div
                role="group"
                aria-labelledby={`${id}-rate`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-surface-2 p-4"
              >
                <div>
                  <h3 id={`${id}-rate`} className="text-sm font-medium text-ink">
                    {t("loan.rate")}
                  </h3>
                  <p className="mt-0.5 text-xs text-body">
                    {t("loan.rateHint", { months: bank.fixedMonths })}
                  </p>
                  {customRate !== null && customRate !== listedBank.rate && (
                    <button
                      type="button"
                      onClick={() => setCustomRate(null)}
                      className="mt-1 min-h-6 text-xs font-medium text-brand underline underline-offset-2"
                    >
                      {t("loan.rateReset", {
                        bank: listedBank.name,
                        rate: pct(listedBank.rate),
                      })}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="icon"
                    className="size-11"
                    aria-label={t("loan.decreaseRate")}
                    disabled={bank.rate <= 0}
                    onClick={() => stepRate(-1)}
                  >
                    <Minus aria-hidden />
                  </Button>
                  <output className="w-16 text-center text-lg font-semibold text-ink tabular-nums">
                    {pct(bank.rate)}
                  </output>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="size-11"
                    aria-label={t("loan.increaseRate")}
                    disabled={bank.rate >= MAX_RATE}
                    onClick={() => stepRate(1)}
                  >
                    <Plus aria-hidden />
                  </Button>
                </div>
              </div>
            </div>
          </StepCard>
        </div>

        <aside
          ref={resultRef}
          id={`${id}-aside`}
          aria-labelledby={`${id}-result`}
          className="overflow-hidden rounded-lg border border-line bg-white lg:sticky lg:top-[calc(var(--spacing-header)+1rem)]"
        >
          <div className="bg-navy p-5 text-white sm:p-6">
            <h2 id={`${id}-result`} className="text-sm font-medium text-white/85">
              {t("loan.firstPayment")}
            </h2>
            <p
              aria-live="polite"
              className="mt-1 text-3xl font-semibold tracking-tight tabular-nums"
            >
              {vnd(first.payment)}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-white/20 pt-4 text-sm">
              {highest.month > 1 && (
                <div>
                  <dt className="text-white/75">{t("loan.highest", { month: highest.month })}</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums">{vnd(highest.payment)}</dd>
                </div>
              )}
              <div>
                <dt className="text-white/75">{t("loan.last")}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">{vnd(last.payment)}</dd>
              </div>
            </dl>
          </div>
          <div className="p-5 sm:p-6">
            <dl className="divide-y divide-line text-sm tabular-nums">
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
                  className="font-medium text-[#15803d]"
                />
              )}
              <Line label={t("loan.totalPayable")} value={vnd(result.totalPayable)} strong />
            </dl>
            <Button asChild block className="mt-5">
              <Link href={depositHref}>{t("deposit")}</Link>
            </Button>
            <Button asChild block variant="secondary" className="mt-3">
              <Link href="/tham-dinh-vay">{t("loan.appraisal")}</Link>
            </Button>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              {t("loan.disclaimer", { date: loans.asOf.split("-").reverse().join("/") })}
            </p>
          </div>
        </aside>
      </div>

      <section
        aria-labelledby={`${id}-schedule`}
        className="rounded-lg border border-line bg-white p-4 sm:p-6"
      >
        <h2 id={`${id}-schedule`} className="text-xl font-semibold text-ink">
          {t("loan.schedule")}
        </h2>
        <p className="mt-1 mb-6 text-sm text-body">{t("loan.scheduleNote")}</p>
        <Tabs value={view} onValueChange={setView} variant="pill">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList aria-label={t("loan.schedule")}>
              <TabsTrigger value="year" className="min-h-11">
                {t("loan.byYear")}
              </TabsTrigger>
              <TabsTrigger value="month" className="min-h-11">
                {t("loan.byMonth")}
              </TabsTrigger>
            </TabsList>
            {view === "month" && (
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  className="h-11 px-3 text-sm sm:px-4"
                  aria-label={t("loan.prevYear")}
                  disabled={year <= 1}
                  onClick={() => setPickedYear(year - 1)}
                >
                  <ChevronLeft aria-hidden />
                  <span className="hidden sm:inline">{t("loan.prevYear")}</span>
                </Button>
                <span
                  aria-live="polite"
                  className="min-w-20 text-center text-sm font-semibold text-ink tabular-nums"
                >
                  {t("loan.yearOf", { year, count: years.length })}
                </span>
                <Button
                  variant="secondary"
                  className="h-11 px-3 text-sm sm:px-4"
                  disabled={year >= years.length}
                  onClick={() => setPickedYear(year + 1)}
                >
                  {t("loan.nextYear")}
                  <ChevronRight aria-hidden />
                </Button>
              </div>
            )}
          </div>
          {/* Một khung cho cả hai tab để bấm cột năm không làm mất focus trên biểu đồ */}
          <TabsContent value={view} className="space-y-6">
            {view === "year" ? (
              <LoanChart
                title={t("loan.yearTotal")}
                note={t("loan.chartNote")}
                max={Math.max(...years.map((y) => y.payment), 1)}
                bars={years.map((y) => ({
                  ...y,
                  label: t("loan.year", { year: y.year }),
                  name: t("loan.year", { year: y.year }),
                  interest: y.interest - y.support,
                }))}
                onSelect={(i) => {
                  setPickedYear(i + 1);
                  setView("month");
                }}
              />
            ) : (
              <LoanChart
                title={t("loan.monthTotal", { year })}
                note={t("loan.chartNoteMonth")}
                max={Math.max(highest.payment, 1)}
                bars={monthRows.map((r) => ({
                  ...r,
                  label: String(r.month),
                  name: t("loan.month", { month: r.month }),
                  interest: r.interest - r.support,
                }))}
              />
            )}
            <ScheduleTable
              label={t(view === "year" ? "loan.byYear" : "loan.byMonth")}
              firstCol={t(view === "year" ? "loan.yearCol" : "loan.col.month")}
              supported={supported}
              rows={
                view === "year"
                  ? years.map((y) => ({ ...y, key: y.year, name: String(y.year) }))
                  : monthRows.map((r) => ({
                      ...r,
                      key: r.month,
                      name: String(r.month),
                      note: pct(r.rate),
                    }))
              }
            />
          </TabsContent>
        </Tabs>
      </section>

      <div
        inert={resultSeen}
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-line bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 motion-reduce:transition-none lg:hidden",
          resultSeen ? "translate-y-full" : "translate-y-0",
        )}
      >
        <div className="min-w-0">
          <p className="text-xs text-body">{t("loan.firstPayment")}</p>
          <p className="truncate text-lg font-semibold text-ink tabular-nums">
            {vnd(first.payment)}
          </p>
        </div>
        <Button
          className="h-11 shrink-0 px-4"
          onClick={() => resultRef.current?.scrollIntoView({ block: "start" })}
        >
          {t("loan.viewResult")}
        </Button>
      </div>
    </div>
  );
}

type ScheduleRow = Omit<LoanYear, "year"> & { key: number; name: string; note?: string };

function ScheduleTable({
  label,
  firstCol,
  rows,
  supported,
}: {
  label: string;
  firstCol: string;
  rows: ScheduleRow[];
  supported: boolean;
}) {
  const t = useTranslations("Tools.loan");
  const locale = useLocale() as "vi" | "en";
  const n = (v: number) => formatNumber(v, locale);
  const sum = (k: "payment" | "principal" | "interest" | "support") =>
    rows.reduce((total, r) => total + r[k], 0);
  const head = "px-3 py-3 font-medium whitespace-nowrap";
  const cell = "px-3 py-2.5 whitespace-nowrap";
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      data-lenis-prevent
      className="max-h-[32rem] overflow-auto rounded-sm border border-line"
    >
      <table className="w-full text-right text-sm tabular-nums">
        <thead className="sticky top-0 bg-surface text-xs text-body">
          <tr>
            <th scope="col" className={cn(head, "text-left")}>
              {firstCol}
            </th>
            <th scope="col" className={head}>
              {t("col.payment")}
            </th>
            <th scope="col" className={head}>
              {t("col.principal")}
            </th>
            <th scope="col" className={head}>
              {t("col.interest")}
            </th>
            {supported && (
              <th scope="col" className={head}>
                {t("col.support")}
              </th>
            )}
            <th scope="col" className={head}>
              {t("col.closing")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.key} className="hover:bg-surface-2">
              <th scope="row" className={cn(cell, "text-left font-normal text-ink")}>
                {r.name}
                {r.note && <span className="ml-1.5 text-xs text-muted">({r.note})</span>}
              </th>
              <td className={cn(cell, "font-semibold text-ink")}>{n(r.payment)}</td>
              <td className={cell}>{n(r.principal)}</td>
              <td className={cell}>{n(r.interest)}</td>
              {supported && (
                <td className={cn(cell, "text-[#15803d]")}>
                  {r.support ? `-${n(r.support)}` : "0"}
                </td>
              )}
              <td className={cell}>{n(r.closing)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="sticky bottom-0 bg-surface font-semibold text-ink">
          <tr>
            <th scope="row" className={cn(cell, "text-left")}>
              {t("col.total")}
            </th>
            <td className={cell}>{n(sum("payment"))}</td>
            <td className={cell}>{n(sum("principal"))}</td>
            <td className={cell}>{n(sum("interest"))}</td>
            {supported && (
              <td className={cn(cell, "text-[#15803d]")}>
                {sum("support") ? `-${n(sum("support"))}` : "0"}
              </td>
            )}
            <td className={cell} />
          </tr>
        </tfoot>
      </table>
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
