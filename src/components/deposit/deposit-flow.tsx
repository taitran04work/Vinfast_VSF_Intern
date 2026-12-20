"use client";

import { useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, LogIn } from "lucide-react";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { CheckboxField, RadioCard, RadioGroup, Switch } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { Stepper } from "@/components/ui/stepper";
import { SwatchGroup } from "@/components/ui/swatch";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import {
  previewPrice,
  type CatalogLocation,
  type CatalogVehicle,
  type Province,
} from "@/lib/catalog/types";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DepositKind, OrderOut, VoucherValidateOut } from "./types";

type Battery = "included" | "rental";
type Selection = {
  model: string;
  variant: string;
  exterior: string;
  interior: string;
  battery: Battery;
};
type Info = {
  customerType: "individual" | "business";
  companyName: string;
  taxCode: string;
  fullName: string;
  phone: string;
  idNumber: string;
  email: string;
  promotion: boolean;
  salesCode: string;
  provinceCode: string;
  showroomSlug: string;
};
type Method = "atm" | "card" | "qr";

const STEP2_FIELDS = new Set([
  "customerType",
  "companyName",
  "taxCode",
  "fullName",
  "phone",
  "idNumber",
  "email",
  "voucherCode",
  "salesCode",
  "provinceCode",
  "showroomSlug",
]);

/** Lựa chọn mặc định của một mẫu xe: phiên bản rẻ nhất, màu và nội thất đầu tiên, bao gồm pin. */
function defaults(model: CatalogVehicle, from: Partial<Selection> = {}): Selection {
  const has = (list: { slug: string }[], slug?: string | null) =>
    slug && list.some((x) => x.slug === slug) ? slug : (list[0]?.slug ?? "");
  const exteriors = model.colors.filter((c) => c.type === "exterior");
  const interiors = model.colors.filter((c) => c.type === "interior");
  const batteries = model.batteryOptions.map((b) => b.kind);
  return {
    model: model.slug,
    variant: has(model.variants, from.variant),
    exterior: has(exteriors, from.exterior),
    interior: has(interiors, from.interior),
    battery: from.battery && batteries.includes(from.battery) ? from.battery : "included",
  };
}

/** Selection -> body của /orders/quote, /vouchers/validate, /orders (SPEC §6.7). */
function selectionBody(model: CatalogVehicle, s: Selection) {
  return {
    modelSlug: s.model,
    variantSlug: s.variant,
    exteriorSlug: s.exterior,
    interiorSlug: s.interior || null,
    battery: model.batteryOptions.length ? s.battery : null,
  };
}

const selectionKey = (s: Selection) => Object.values(s).join("|");

function omit(errors: Record<string, string>, key: string) {
  const rest = { ...errors };
  delete rest[key];
  return rest;
}

interface Props {
  kind: DepositKind;
  models: CatalogVehicle[];
  provinces: Province[];
  showrooms: CatalogLocation[];
}

/**
 * Đặt cọc 3 bước (F-20). Lựa chọn xe nằm trên URL (?model=&variant=&exterior=&interior=&battery=) để
 * giữ nguyên khi tải lại hay đăng nhập. Giá ở bước 1 tính trên client; số tiền trong đơn do API tính lại.
 */
export function DepositFlow({ kind, models, provinces, showrooms }: Props) {
  const t = useTranslations("Deposit");
  const locale = useLocale() as "vi" | "en";
  const vnd = (n: number) => formatVnd(n, locale);
  const params = useSearchParams();
  const router = useRouter();
  const { user, openAuth } = useAuth();
  const { message, fieldErrors } = useAuthErrors();
  const id = useId();

  const [selection, setSelectionState] = useState<Selection>(() => {
    const model = models.find((m) => m.slug === params.get("model")) ?? models[0];
    return defaults(model, {
      variant: params.get("variant") ?? undefined,
      exterior: params.get("exterior") ?? undefined,
      interior: params.get("interior") ?? undefined,
      battery: (params.get("battery") as Battery | null) ?? undefined,
    });
  });
  const model = models.find((m) => m.slug === selection.model) ?? models[0];
  const [group, setGroup] = useState(model.group === "service" ? "service" : "personal");
  const [step, setStepState] = useState(0);
  const stepsRef = useRef<HTMLElement>(null);
  function setStep(next: number) {
    setStepState(next);
    // Đổi bước thì đưa đầu phần các bước vào tầm nhìn (trên mobile form dài, nút ở cuối trang)
    const top = stepsRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) stepsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const [info, setInfo] = useState<Partial<Info>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [voucherInput, setVoucherInput] = useState("");
  const [voucher, setVoucher] = useState<(VoucherValidateOut & { key: string }) | null>(null);
  const [voucherPending, setVoucherPending] = useState(false);
  const [method, setMethod] = useState<Method>("qr");
  const [accept, setAccept] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function setSelection(next: Selection) {
    setSelectionState(next);
    // Đồng bộ URL không điều hướng: Next giữ useSearchParams khớp với history.replaceState
    const qs = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) qs.set(k, v);
    if (!next.interior) qs.delete("interior");
    window.history.replaceState(null, "", `?${qs.toString()}`);
  }

  // Giá trị form: người dùng chưa sửa thì lấy từ tài khoản
  const v: Info = {
    customerType: info.customerType ?? "individual",
    companyName: info.companyName ?? "",
    taxCode: info.taxCode ?? "",
    fullName: info.fullName ?? user?.name ?? "",
    phone: info.phone ?? user?.phone ?? "",
    idNumber: info.idNumber ?? "",
    email: info.email ?? user?.email ?? "",
    promotion: info.promotion ?? false,
    salesCode: info.salesCode ?? "",
    provinceCode: info.provinceCode ?? "",
    showroomSlug: info.showroomSlug ?? "",
  };
  const set = (patch: Partial<Info>) => {
    setInfo((i) => ({ ...i, ...patch }));
    setErrors((e) => Object.keys(patch).reduce(omit, e));
  };

  const exteriors = model.colors.filter((c) => c.type === "exterior");
  const interiors = model.colors.filter((c) => c.type === "interior");
  const premiumSurcharge = exteriors.find((c) => c.tier === "premium")?.surcharge ?? 0;
  const subtotal = previewPrice(model, selection) ?? 0;
  // Voucher đã áp dụng chỉ còn hiệu lực khi lựa chọn xe không đổi
  const activeVoucher = voucher && voucher.key === selectionKey(selection) ? voucher : null;
  const discount = activeVoucher?.discount ?? 0;
  const variant = model.variants.find((x) => x.slug === selection.variant);
  const exterior = exteriors.find((c) => c.slug === selection.exterior);
  const interior = interiors.find((c) => c.slug === selection.interior);
  const groups = kind === "cars" ? (["personal", "service"] as const) : null;
  const pickerModels = groups
    ? models.filter((m) => (group === "service") === (m.group === "service"))
    : models;
  const provinceOptions = useMemo(() => {
    const withShowroom = new Set(showrooms.map((s) => s.provinceCode));
    return provinces.filter((p) => withShowroom.has(p.code));
  }, [provinces, showrooms]);
  const showroomOptions = showrooms.filter((s) => s.provinceCode === v.provinceCode);
  const showroom = showrooms.find((s) => s.slug === v.showroomSlug);

  async function applyVoucher() {
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;
    setVoucherPending(true);
    const res = await api<VoucherValidateOut>("/vouchers/validate", {
      method: "POST",
      json: { ...selectionBody(model, selection), code },
    });
    setVoucherPending(false);
    if (res.ok) {
      setVoucher({ ...res.data, key: selectionKey(selection) });
      setErrors((e) => omit(e, "voucherCode"));
    } else {
      setVoucher(null);
      setErrors((e) => ({
        ...e,
        voucherCode: fieldErrors(res.error).voucherCode ?? message(res.error.code),
      }));
    }
  }

  /** Kiểm tra nhanh ở client cho bước 2; API kiểm tra lại đầy đủ khi tạo đơn. */
  function validateInfo(): boolean {
    const e: Record<string, string> = {};
    const required = message("required");
    if (v.fullName.trim().length < 2) e.fullName = required;
    if (!/^(\+?84|0)\d{9}$/.test(v.phone.replace(/[\s.-]/g, ""))) e.phone = message("phoneInvalid");
    if (!/^\d{12}$/.test(v.idNumber)) e.idNumber = message("idNumberInvalid");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = message("emailInvalid");
    if (v.customerType === "business") {
      if (!v.companyName.trim()) e.companyName = required;
      if (!/^\d{10}(\d{3})?$/.test(v.taxCode)) e.taxCode = message("taxCodeInvalid");
    }
    if (!v.provinceCode) e.provinceCode = required;
    if (!v.showroomSlug) e.showroomSlug = required;
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    if (!accept) {
      setErrors({ acceptTerms: message("termsRequired") });
      return;
    }
    setSubmitting(true);
    setFormError(undefined);
    const business = v.customerType === "business";
    const res = await api<OrderOut>("/orders", {
      method: "POST",
      json: {
        ...selectionBody(model, selection),
        customerType: v.customerType,
        fullName: v.fullName.trim(),
        phone: v.phone,
        idNumber: v.idNumber,
        email: v.email,
        companyName: business ? v.companyName.trim() : null,
        taxCode: business ? v.taxCode : null,
        provinceCode: v.provinceCode,
        showroomSlug: v.showroomSlug,
        promotionCode: v.promotion ? "PROMO-THANG-12" : null,
        voucherCode: activeVoucher?.code ?? null,
        salesCode: v.salesCode.trim() || null,
        paymentMethod: method,
        acceptTerms: accept,
      },
    });
    setSubmitting(false);
    if (res.ok) {
      router.push(`/dat-coc/thanh-toan/${res.data.code}`);
      return;
    }
    if (res.status === 401) {
      openAuth("login");
      return;
    }
    const fields = fieldErrors(res.error);
    setErrors(fields);
    if (Object.keys(fields).some((k) => STEP2_FIELDS.has(k))) setStep(1);
    else if (Object.keys(fields).length === 0) setFormError(message(res.error.code));
  }

  const steps = [t("steps.select"), t("steps.info"), t("steps.pay")];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-12">
      {/* Trái: xe đang chọn và dải chọn mẫu xe */}
      <section className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
        <div className="relative aspect-[16/10] overflow-hidden rounded-sm bg-surface">
          {model.image && (
            <Image
              src={model.image}
              alt={model.name}
              fill
              priority
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-contain p-6"
            />
          )}
          {exterior && (
            <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs text-ink">
              <span
                className="size-3 rounded-full border border-black/10"
                style={{ background: exterior.hex }}
              />
              {exterior.name}
            </span>
          )}
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-ink">{model.name}</h2>
          <p className="mt-1 text-sm text-muted">
            {[
              model.rangeKm ? t("range", { km: model.rangeKm }) : null,
              kind === "cars" ? t("seats", { n: model.seats }) : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {groups && (
            <div className="flex gap-6 border-b border-line" role="tablist">
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={group === g}
                  onClick={() => setGroup(g)}
                  className={cn(
                    "-mb-px border-b-2 pb-2 text-sm font-medium",
                    group === g ? "border-brand text-ink" : "border-transparent text-muted",
                  )}
                >
                  {t(`tabs.${g}`)}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {pickerModels.map((m) => (
              <button
                key={m.slug}
                type="button"
                disabled={step > 0}
                onClick={() => setSelection(defaults(m))}
                aria-pressed={m.slug === model.slug}
                className={cn(
                  "shrink-0 rounded-sm border px-4 py-2 text-sm whitespace-nowrap transition-colors disabled:opacity-50",
                  m.slug === model.slug
                    ? "border-brand bg-brand-50/40 font-medium text-ink"
                    : "border-line text-body hover:border-line-strong",
                )}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Phải: các bước */}
      <section ref={stepsRef} className="flex scroll-mt-24 flex-col gap-6">
        <Stepper steps={steps} current={step} />

        {step === 0 && (
          <div className="flex flex-col gap-6">
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 font-semibold text-ink">{t("variant")}</legend>
              <RadioGroup
                value={selection.variant}
                onValueChange={(variant) => setSelection({ ...selection, variant })}
              >
                {model.variants.map((x) => (
                  <RadioCard key={x.slug} value={x.slug}>
                    <span className="block font-medium text-ink">
                      {model.name} {x.name}
                    </span>
                    <span className="text-sm text-muted">
                      {t("fromPrice", { price: vnd(x.price) })}
                    </span>
                  </RadioCard>
                ))}
              </RadioGroup>
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 font-semibold text-ink">{t("exterior")}</legend>
              {(["basic", "premium"] as const).map((tier) => {
                const options = exteriors.filter((c) => c.tier === tier);
                if (!options.length) return null;
                return (
                  <div key={tier} className="flex flex-col gap-2">
                    <p className="text-sm text-muted">
                      {tier === "basic"
                        ? t("basicColors")
                        : t("premiumColors", { price: vnd(premiumSurcharge) })}
                    </p>
                    <SwatchGroup
                      label={t("exterior")}
                      value={exterior?.tier === tier ? selection.exterior : ""}
                      onValueChange={(ext) => setSelection({ ...selection, exterior: ext })}
                      options={options.map((c) => ({ value: c.slug, name: c.name, color: c.hex }))}
                    />
                  </div>
                );
              })}
            </fieldset>

            {interiors.length > 0 && (
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-3 font-semibold text-ink">
                  {t("interior")}
                  {interior && <span className="ml-2 font-normal text-muted">{interior.name}</span>}
                </legend>
                <SwatchGroup
                  label={t("interior")}
                  value={selection.interior}
                  onValueChange={(int) => setSelection({ ...selection, interior: int })}
                  options={interiors.map((c) => ({ value: c.slug, name: c.name, color: c.hex }))}
                />
              </fieldset>
            )}

            {model.batteryOptions.length > 1 && (
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-3 font-semibold text-ink">{t("battery")}</legend>
                <RadioGroup
                  className="grid-cols-2"
                  value={selection.battery}
                  onValueChange={(b) => setSelection({ ...selection, battery: b as Battery })}
                >
                  {model.batteryOptions.map((b) => (
                    <RadioCard key={b.kind} value={b.kind}>
                      {b.kind === "included" ? t("batteryIncluded") : t("batteryRental")}
                    </RadioCard>
                  ))}
                </RadioGroup>
              </fieldset>
            )}

            {kind === "cars" && (
              <div className="flex gap-6 text-sm">
                <Link href="/du-toan/tra-gop" className="text-brand hover:underline">
                  {t("estimates")}
                </Link>
                <Link href="/du-toan/lan-banh" className="text-brand hover:underline">
                  {t("estimatesRolling")}
                </Link>
              </div>
            )}

            <div className="flex items-end justify-between gap-4 border-t border-line pt-4">
              <div>
                <p className="text-sm text-muted">
                  {selection.battery === "rental" ? t("totalLabelRental") : t("totalLabel")}
                </p>
                <p className="text-2xl font-semibold text-ink" aria-live="polite">
                  {vnd(subtotal)}
                </p>
              </div>
              <Button
                disabled={!variant || !exterior || (interiors.length > 0 && !interior)}
                onClick={() => setStep(1)}
              >
                {t("next")}
              </Button>
            </div>
          </div>
        )}

        {step === 1 && user === undefined && (
          <div className="h-64 animate-pulse rounded-sm bg-surface" aria-busy />
        )}

        {step === 1 && user === null && (
          <div className="flex flex-col items-start gap-4 rounded-sm border border-line p-6">
            <p className="text-body">{t("loginRequired")}</p>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setStep(0)}>
                {t("back")}
              </Button>
              <Button onClick={() => openAuth("login")}>
                <LogIn aria-hidden />
                {t("login")}
              </Button>
            </div>
          </div>
        )}

        {step === 1 && user && (
          <form
            noValidate
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (validateInfo()) setStep(2);
            }}
          >
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-sm font-medium text-ink">{t("customerType")}</legend>
              <RadioGroup
                className="grid-cols-2"
                value={v.customerType}
                onValueChange={(c) => set({ customerType: c as Info["customerType"] })}
              >
                <RadioCard value="individual">{t("individual")}</RadioCard>
                <RadioCard value="business">{t("business")}</RadioCard>
              </RadioGroup>
            </fieldset>

            {v.customerType === "business" && (
              <>
                <TextField
                  id={`${id}-company`}
                  label={t("companyName")}
                  required
                  value={v.companyName}
                  error={errors.companyName}
                  onChange={(companyName) => set({ companyName })}
                />
                <TextField
                  id={`${id}-tax`}
                  label={t("taxCode")}
                  required
                  inputMode="numeric"
                  value={v.taxCode}
                  error={errors.taxCode}
                  onChange={(taxCode) => set({ taxCode })}
                />
              </>
            )}
            <TextField
              id={`${id}-name`}
              label={t("fullName")}
              required
              autoComplete="name"
              value={v.fullName}
              error={errors.fullName}
              onChange={(fullName) => set({ fullName })}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id={`${id}-phone`}
                label={t("phone")}
                required
                type="tel"
                autoComplete="tel"
                value={v.phone}
                error={errors.phone}
                onChange={(phone) => set({ phone })}
              />
              <TextField
                id={`${id}-cccd`}
                label={t("idNumber")}
                required
                inputMode="numeric"
                maxLength={12}
                hint={t("idNumberHint")}
                value={v.idNumber}
                error={errors.idNumber}
                onChange={(idNumber) => set({ idNumber: idNumber.replace(/\D/g, "") })}
              />
            </div>
            <TextField
              id={`${id}-email`}
              label={t("email")}
              required
              type="email"
              autoComplete="email"
              value={v.email}
              error={errors.email}
              onChange={(email) => set({ email })}
            />

            <div className="flex flex-col gap-2 rounded-sm bg-surface p-4">
              <label className="flex items-center justify-between gap-4 text-sm font-medium text-ink">
                {t("promotion")}
                <Switch checked={v.promotion} onCheckedChange={(promotion) => set({ promotion })} />
              </label>
              {v.promotion && (
                <p className="text-sm text-muted">
                  {t("promotionDefault")}. {t("promotionHint")}
                </p>
              )}
            </div>

            <Field
              label={t("voucher")}
              htmlFor={`${id}-voucher`}
              error={errors.voucherCode}
              hint={
                activeVoucher
                  ? t("voucherApplied", {
                      code: activeVoucher.code,
                      amount: vnd(activeVoucher.discount),
                    })
                  : undefined
              }
            >
              <div className="flex gap-2">
                <Input
                  id={`${id}-voucher`}
                  value={activeVoucher ? activeVoucher.code : voucherInput}
                  disabled={!!activeVoucher}
                  placeholder={t("voucherPlaceholder")}
                  aria-invalid={!!errors.voucherCode || undefined}
                  onChange={(e) => setVoucherInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void applyVoucher();
                    }
                  }}
                />
                {activeVoucher ? (
                  <Button type="button" variant="secondary" onClick={() => setVoucher(null)}>
                    {t("remove")}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    loading={voucherPending}
                    onClick={() => void applyVoucher()}
                  >
                    {t("apply")}
                  </Button>
                )}
              </div>
            </Field>

            <fieldset className="flex flex-col gap-4">
              <legend className="mb-3 font-semibold text-ink">{t("showroomSection")}</legend>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label={t("province")}
                  htmlFor={`${id}-province`}
                  required
                  error={errors.provinceCode}
                >
                  <NativeSelect
                    id={`${id}-province`}
                    value={v.provinceCode}
                    aria-invalid={!!errors.provinceCode || undefined}
                    onChange={(e) => set({ provinceCode: e.target.value, showroomSlug: "" })}
                  >
                    <option value="" disabled>
                      {t("choose")}
                    </option>
                    {provinceOptions.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field
                  label={t("showroom")}
                  htmlFor={`${id}-showroom`}
                  required
                  error={errors.showroomSlug}
                >
                  <NativeSelect
                    id={`${id}-showroom`}
                    value={v.showroomSlug}
                    disabled={!v.provinceCode}
                    aria-invalid={!!errors.showroomSlug || undefined}
                    onChange={(e) => set({ showroomSlug: e.target.value })}
                  >
                    <option value="" disabled>
                      {t("choose")}
                    </option>
                    {showroomOptions.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              </div>
              {showroom && <p className="text-sm text-muted">{showroom.address}</p>}
            </fieldset>

            <TextField
              id={`${id}-sales`}
              label={t("salesCode")}
              value={v.salesCode}
              error={errors.salesCode}
              onChange={(salesCode) => set({ salesCode })}
            />

            <div className="flex justify-between gap-3 border-t border-line pt-4">
              <Button type="button" variant="secondary" onClick={() => setStep(0)}>
                {t("back")}
              </Button>
              <Button type="submit">{t("next")}</Button>
            </div>
          </form>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-6">
            <div className="rounded-sm border border-line">
              <h3 className="border-b border-line px-5 py-3 font-semibold text-ink">
                {t("summary")}
              </h3>
              <dl className="divide-y divide-line text-sm">
                <Row label={t("model")} value={`${model.name} ${variant?.name ?? ""}`} />
                <Row
                  label={t("color")}
                  value={[exterior?.name, interior?.name].filter(Boolean).join(" / ")}
                />
                {model.batteryOptions.length > 1 && (
                  <Row
                    label={t("battery")}
                    value={
                      selection.battery === "rental" ? t("batteryRental") : t("batteryIncluded")
                    }
                  />
                )}
                <Row label={t("showroom")} value={showroom?.name ?? ""} />
                <Row label={t("subtotal")} value={vnd(subtotal)} />
                {activeVoucher && (
                  <Row
                    label={`${t("discount")} (${activeVoucher.code})`}
                    value={`− ${vnd(discount)}`}
                  />
                )}
                <Row label={t("total")} value={vnd(subtotal - discount)} strong />
                <Row label={t("deposit")} value={vnd(model.depositAmount)} strong accent />
              </dl>
            </div>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 font-semibold text-ink">{t("paymentMethod")}</legend>
              <RadioGroup value={method} onValueChange={(m) => setMethod(m as Method)}>
                {(["atm", "card", "qr"] as const).map((m) => (
                  <RadioCard key={m} value={m}>
                    {t(`methods.${m}`)}
                  </RadioCard>
                ))}
              </RadioGroup>
            </fieldset>

            <div className="flex flex-col gap-1">
              <CheckboxField
                id={`${id}-terms`}
                checked={accept}
                aria-invalid={!!errors.acceptTerms || undefined}
                onCheckedChange={(c) => {
                  setAccept(c === true);
                  setErrors((e) => omit(e, "acceptTerms"));
                }}
                label={t.rich("acceptTerms", {
                  link: (chunks) => (
                    <Link
                      href="/dieu-khoan#dat-coc"
                      target="_blank"
                      className="text-brand underline"
                    >
                      {chunks}
                    </Link>
                  ),
                })}
              />
              {errors.acceptTerms && (
                <p role="alert" className="text-xs text-danger">
                  {errors.acceptTerms}
                </p>
              )}
            </div>

            {formError && (
              <p role="alert" className="rounded-sm bg-danger/10 px-3 py-2 text-sm text-danger">
                {formError}
              </p>
            )}
            <p className="flex items-center gap-2 text-xs text-muted">
              <CheckCircle2 className="size-4 text-success" aria-hidden />
              {t("demoNotice")}
            </p>
            <div className="flex justify-between gap-3 border-t border-line pt-4">
              <Button variant="secondary" onClick={() => setStep(1)} disabled={submitting}>
                {t("back")}
              </Button>
              <Button onClick={() => void submit()} loading={submitting}>
                {t("pay")} {vnd(model.depositAmount)}
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  error,
  hint,
  required,
  onChange,
  ...props
}: Omit<React.ComponentProps<"input">, "onChange" | "value"> & {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label} htmlFor={id} required={required} error={error} hint={hint}>
      <Input
        id={id}
        value={value}
        required={required}
        aria-invalid={!!error || undefined}
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
    </Field>
  );
}

function Row({
  label,
  value,
  strong,
  accent,
}: {
  label: string;
  value: string;
  strong?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4 px-5 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className={cn("text-right text-ink", strong && "font-semibold", accent && "text-brand")}>
        {value}
      </dd>
    </div>
  );
}
