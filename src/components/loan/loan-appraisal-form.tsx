"use client";

import { useId, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Honeypot } from "@/components/ui/honeypot";
import { Input, NativeSelect } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatNumber, formatVnd } from "@/lib/format";

type Locale = "vi" | "en";
type Option = { value: string; label: string };
type Props = { models: Option[]; provinces: Option[]; terms: number[] };

const T = {
  fullName: { vi: "Họ và tên", en: "Full name" },
  phone: { vi: "Số điện thoại", en: "Phone" },
  email: { vi: "Email", en: "Email" },
  province: { vi: "Tỉnh/Thành phố", en: "Province/City" },
  model: { vi: "Mẫu xe quan tâm", en: "Model of interest" },
  income: { vi: "Thu nhập hằng tháng", en: "Monthly income" },
  amount: { vi: "Khoản vay mong muốn (đ)", en: "Desired loan (VND)" },
  term: { vi: "Kỳ hạn vay", en: "Loan term" },
  months: { vi: "tháng", en: "months" },
  choose: { vi: "Chọn", en: "Select" },
  consent: {
    vi: "Tôi đồng ý để VinFast và đối tác tài chính liên hệ, xử lý dữ liệu cá nhân theo",
    en: "I agree that VinFast and its finance partners may contact me and process my data under the",
  },
  policy: { vi: "chính sách bảo mật", en: "privacy policy" },
  submit: { vi: "Gửi yêu cầu thẩm định", en: "Request pre-approval" },
  successTitle: { vi: "Đã nhận yêu cầu", en: "Request received" },
  successBody: {
    vi: "Chuyên viên tài chính sẽ liên hệ bạn trong 24 giờ làm việc.",
    en: "A finance specialist will contact you within 24 business hours.",
  },
  again: { vi: "Gửi yêu cầu khác", en: "Send another request" },
  estimate: { vi: "Dự toán trả góp", en: "Loan estimate" },
  errName: { vi: "Vui lòng nhập họ tên", en: "Please enter your name" },
  errPhone: { vi: "Số điện thoại gồm 10 số, bắt đầu bằng 0", en: "10 digits starting with 0" },
  errEmail: { vi: "Email không hợp lệ", en: "Invalid email" },
  errRequired: { vi: "Vui lòng chọn", en: "Please select" },
  errAmount: { vi: "Nhập khoản vay hợp lệ", en: "Enter a valid amount" },
  errConsent: { vi: "Vui lòng đồng ý để tiếp tục", en: "Please agree to continue" },
  errRate: {
    vi: "Bạn gửi quá nhiều lần, vui lòng thử lại sau.",
    en: "Too many requests, please try again later.",
  },
  errServer: {
    vi: "Chưa gửi được yêu cầu, vui lòng thử lại.",
    en: "Could not send your request, please try again.",
  },
} satisfies Record<string, Record<Locale, string>>;

const INCOMES: Option[] = [
  { value: "<10", label: "< 10 triệu" },
  { value: "10-20", label: "10 – 20 triệu" },
  { value: "20-35", label: "20 – 35 triệu" },
  { value: "35-50", label: "35 – 50 triệu" },
  { value: ">50", label: "> 50 triệu" },
];
const INCOMES_EN: Record<string, string> = {
  "<10": "< 10 million",
  "10-20": "10 – 20 million",
  "20-35": "20 – 35 million",
  "35-50": "35 – 50 million",
  ">50": "> 50 million",
};

const PHONE_RE = /^0\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Errors = Partial<Record<string, string>>;

/**
 * Form thẩm định vay: gửi lên `POST /leads` (giống form báo giá) với `paymentMethod: "loan"`, thu nhập,
 * khoản vay và kỳ hạn ghi vào `note` để nhân viên tư vấn liên hệ.
 */
export function LoanAppraisalForm({ models, provinces, terms }: Props) {
  const locale = useLocale() as Locale;
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [consent, setConsent] = useState(false);
  const [amount, setAmount] = useState(0);
  const t = (k: keyof typeof T) => T[k][locale];
  const clear = (k: string) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));

  if (done) {
    return (
      <div className="flex flex-col items-center rounded-lg bg-white p-8 text-center shadow-lg ring-1 ring-line md:p-12">
        <CheckCircle2 className="size-14 text-success" strokeWidth={1.5} aria-hidden />
        <h2 className="mt-4 text-2xl font-light text-ink">{t("successTitle")}</h2>
        <p className="mt-2 text-body">{t("successBody")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button variant="outline" onClick={() => setDone(false)}>
            {t("again")}
          </Button>
          <Button asChild>
            <Link href="/du-toan/tra-gop">{t("estimate")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const phone = (v.phone ?? "").replace(/[\s.-]/g, "").replace(/^\+84/, "0");
    const errs: Errors = {};
    if ((v.fullName ?? "").trim().length < 2) errs.fullName = t("errName");
    if (!PHONE_RE.test(phone)) errs.phone = t("errPhone");
    if (v.email && !EMAIL_RE.test(v.email.trim())) errs.email = t("errEmail");
    if (!v.provinceCode) errs.provinceCode = t("errRequired");
    if (!v.modelSlug) errs.modelSlug = t("errRequired");
    if (!v.income) errs.income = t("errRequired");
    if (amount < 1_000_000) errs.amount = t("errAmount");
    if (!consent) errs.consent = t("errConsent");
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
      );
      return;
    }

    setPending(true);
    const res = await api("/leads", {
      method: "POST",
      json: {
        fullName: v.fullName.trim(),
        phone,
        email: v.email?.trim() || null,
        modelSlug: v.modelSlug,
        provinceCode: v.provinceCode,
        paymentMethod: "loan",
        note: `Thẩm định vay · Thu nhập: ${v.income} triệu/tháng · Khoản vay: ${formatNumber(amount, "vi")} đ · Kỳ hạn: ${v.term} tháng`,
        consent,
        website: v.website || null,
        source: window.location.pathname,
        locale,
      },
    });
    setPending(false);
    if (res.ok) {
      toast.success(t("successTitle"));
      setDone(true);
      setConsent(false);
      setAmount(0);
      return;
    }
    if (res.status === 400 && res.error.fields) {
      const f = res.error.fields;
      const mapped: Errors = {};
      if (f.fullName) mapped.fullName = t("errName");
      if (f.phone) mapped.phone = t("errPhone");
      if (f.email) mapped.email = t("errEmail");
      if (f.consent) mapped.consent = t("errConsent");
      if (Object.keys(mapped).length > 0) {
        setErrors(mapped);
        return;
      }
    }
    toast.error(res.status === 429 ? t("errRate") : t("errServer"));
  }

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": !!errors[name] || undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-msg` : undefined,
    onChange: () => clear(name),
  });

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={onSubmit}
      className="relative flex flex-col gap-5 rounded-lg bg-white p-6 shadow-lg ring-1 ring-line md:p-8"
    >
      <Honeypot />
      <Field label={t("fullName")} htmlFor={`${id}-fullName`} required error={errors.fullName}>
        <Input {...field("fullName")} autoComplete="name" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("phone")} htmlFor={`${id}-phone`} required error={errors.phone}>
          <Input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" />
        </Field>
        <Field label={t("email")} htmlFor={`${id}-email`} error={errors.email}>
          <Input {...field("email")} type="email" autoComplete="email" />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label={t("province")}
          htmlFor={`${id}-provinceCode`}
          required
          error={errors.provinceCode}
        >
          <NativeSelect {...field("provinceCode")} defaultValue="">
            <option value="" disabled>
              {t("choose")}
            </option>
            {provinces.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("model")} htmlFor={`${id}-modelSlug`} required error={errors.modelSlug}>
          <NativeSelect {...field("modelSlug")} defaultValue="">
            <option value="" disabled>
              {t("choose")}
            </option>
            {models.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("income")} htmlFor={`${id}-income`} required error={errors.income}>
          <NativeSelect {...field("income")} defaultValue="">
            <option value="" disabled>
              {t("choose")}
            </option>
            {INCOMES.map((o) => (
              <option key={o.value} value={o.value}>
                {locale === "vi" ? o.label : INCOMES_EN[o.value]}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("term")} htmlFor={`${id}-term`}>
          <NativeSelect id={`${id}-term`} name="term" defaultValue={String(terms.at(-3) ?? 60)}>
            {terms.map((m) => (
              <option key={m} value={m}>
                {m} {t("months")}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field
        label={t("amount")}
        htmlFor={`${id}-amount`}
        required
        error={errors.amount}
        hint={amount > 0 && !errors.amount ? formatVnd(amount, locale) : undefined}
      >
        <Input
          id={`${id}-amount`}
          inputMode="numeric"
          autoComplete="off"
          placeholder={formatNumber(500_000_000, locale)}
          value={amount ? formatNumber(amount, locale) : ""}
          aria-invalid={!!errors.amount || undefined}
          aria-describedby={`${id}-amount-msg`}
          onChange={(e) => {
            setAmount(Math.min(Number(e.target.value.replace(/\D/g, "")) || 0, 99_999_999_999));
            clear("amount");
          }}
        />
      </Field>
      <div className="flex flex-col gap-1">
        <CheckboxField
          id={`${id}-consent`}
          checked={consent}
          aria-invalid={!!errors.consent || undefined}
          onCheckedChange={(c) => {
            setConsent(c === true);
            clear("consent");
          }}
          label={
            <>
              {t("consent")}{" "}
              <Link href="/chinh-sach-bao-mat" target="_blank" className="text-brand underline">
                {t("policy")}
              </Link>
              .
            </>
          }
        />
        {errors.consent && (
          <p role="alert" className="text-xs text-danger">
            {errors.consent}
          </p>
        )}
      </div>
      <Button type="submit" loading={pending} block>
        {t("submit")}
      </Button>
    </form>
  );
}
