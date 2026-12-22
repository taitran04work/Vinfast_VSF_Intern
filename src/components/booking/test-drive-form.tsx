"use client";

import { useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { ChoiceGroup, ChoiceItem } from "@/components/ui/choice";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { contact } from "@/config/footer";
import { Link } from "@/i18n/navigation";
import type { Province } from "@/lib/catalog/types";
import { ModelCombobox, type TestDriveModel } from "./model-combobox";
import {
  AccountHint,
  BookingSuccess,
  FormError,
  bookingDateRange,
  useBookingSubmit,
  vnDate,
} from "./shared";
import { TestDriveStage } from "./test-drive-stage";

export type ModelOption = { slug: string; name: string };

interface Props {
  models: TestDriveModel[];
  provinces: Province[];
  timeslots: string[];
}

/** Xe hiện sẵn khi vào trang không có `?model=` */
const DEFAULT_MODEL = "vf-9";

/** Đúng thứ tự trên màn hình: lỗi đầu tiên được đưa focus tới */
const FIELD_ORDER = [
  "modelSlug",
  "date",
  "timeslot",
  "fullName",
  "phone",
  "email",
  "provinceCode",
  "address",
  "staffCode",
  "note",
  "consent",
];

/** Giờ hiện tại ở Việt Nam dạng HH:mm, so được với đầu khung giờ "08:00-09:00" */
const vnTime = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

const slotPassed = (date: string, slot: string) => date === vnDate() && slot <= vnTime();

/** Kiểm tra nhẹ trước khi gửi, mã lỗi giống API (SPEC §6.6). API vẫn là nơi quyết định. */
function validate(v: Record<string, string>, consent: boolean) {
  const e: Record<string, string> = {};
  for (const k of ["modelSlug", "date", "timeslot", "fullName", "phone", "provinceCode"]) {
    if (!v[k]?.trim()) e[k] = "required";
  }
  // Ô ngày gõ tay được nên min/max của trình duyệt không chặn hết
  const { min, max } = bookingDateRange();
  if (v.date && v.date < min) e.date = "dateInPast";
  else if (v.date > max) e.date = "dateTooFar";
  if (!e.phone && !/^0\d{9}$/.test(v.phone.replace(/[\s.-]/g, "").replace(/^\+84/, "0"))) {
    e.phone = "phoneInvalid";
  }
  if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) e.email = "emailInvalid";
  if (!consent) e.consent = "consentRequired";
  return e;
}

/** Đăng ký lái thử (F-21). Không cần đăng nhập; mẫu xe nhận từ `?model=`. */
export function TestDriveForm({ models, provinces, timeslots }: Props) {
  const t = useTranslations("Booking");
  const td = useTranslations("Booking.testDrive");
  const tt = useTranslations("Tools");
  const format = useFormatter();
  const params = useSearchParams();
  const { user } = useAuth();
  const id = useId();
  const { submit, fail, pending, errors, clear, formError, done, reset } = useBookingSubmit();
  const [consent, setConsent] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [modelSlug, setModelSlug] = useState(() => {
    const m = params.get("model");
    const has = (slug: string | null) => models.some((x) => x.slug === slug);
    return has(m) ? m! : has(DEFAULT_MODEL) ? DEFAULT_MODEL : (models[0]?.slug ?? "");
  });
  const [date, setDate] = useState("");
  const [timeslot, setTimeslot] = useState("");
  const [province, setProvince] = useState("");

  const range = bookingDateRange();
  const model = models.find((m) => m.slug === modelSlug);
  const dayOf = (d: string) => new Date(`${d}T12:00:00+07:00`);

  if (done) {
    return (
      <div className="mx-auto max-w-2xl bg-white">
        <BookingSuccess
          title={td("success")}
          text={td("successText", {
            model: done.model.name,
            date: format.dateTime(dayOf(done.date), "short"),
            timeslot: done.timeslot,
          })}
          onAgain={() => {
            setDate("");
            setTimeslot("");
            setConsent(false);
            reset();
          }}
        />
      </div>
    );
  }

  /** Đổi giữa ô tô và xe máy điện: chọn sẵn mẫu đầu tiên của loại đó */
  function pickType(type: string) {
    if (type === model?.type) return;
    const ofType = models.filter((m) => m.type === type);
    const next = ofType.find((m) => m.slug === DEFAULT_MODEL) ?? ofType[0];
    if (next) setModelSlug(next.slug);
    clear("modelSlug");
  }

  function pickDate(d: string) {
    setDate(d);
    if (timeslot && slotPassed(d, timeslot)) setTimeslot("");
    clear("date");
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = {
      ...(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>),
      modelSlug,
      date,
      timeslot,
      provinceCode: province,
    } as Record<string, string>;
    const invalid = validate(v, consent);
    if (Object.keys(invalid).length) {
      fail(invalid);
      return showInvalid(Object.keys(invalid));
    }
    const rejected = await submit({
      kind: "test_drive",
      modelSlug,
      fullName: v.fullName,
      phone: v.phone,
      email: v.email || null,
      date,
      timeslot,
      provinceCode: province,
      address: v.address || null,
      note: v.note || null,
      staffCode: v.staffCode || null,
      newsletter,
      consent,
    });
    if (rejected.length) showInvalid(rejected);
  }

  /** Đưa focus tới trường lỗi đầu tiên */
  function showInvalid(names: string[]) {
    const name = FIELD_ORDER.find((f) => names.includes(f));
    if (name) document.getElementById(`${id}-${name}`)?.focus();
  }

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": !!errors[name] || undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-msg` : undefined,
    onChange: () => clear(name),
  });

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-10">
      <div className="lg:sticky lg:top-[calc(var(--spacing-header)+1rem)]">
        {model && <TestDriveStage key={model.slug} model={model} />}
      </div>

      {/* key: điền lại họ tên/email/SĐT từ tài khoản khi phiên đăng nhập tải xong */}
      <form
        key={user?.id ?? "guest"}
        noValidate
        onSubmit={onSubmit}
        className="rounded-lg border border-line bg-white p-4 sm:p-6"
      >
        <AccountHint />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <ChoiceGroup
            value={model?.type ?? ""}
            onValueChange={pickType}
            aria-label={tt("onRoad.vehicleType")}
            className="grid grid-cols-2 sm:col-span-2"
          >
            <ChoiceItem value="car">{tt("cars")}</ChoiceItem>
            <ChoiceItem value="scooter">{tt("scooters")}</ChoiceItem>
          </ChoiceGroup>
          <Field
            label={t("model")}
            htmlFor={`${id}-modelSlug`}
            required
            error={errors.modelSlug}
            className="sm:col-span-2"
          >
            <ModelCombobox
              id={`${id}-modelSlug`}
              models={models}
              value={modelSlug}
              invalid={!!errors.modelSlug}
              describedBy={errors.modelSlug ? `${id}-modelSlug-msg` : undefined}
              onChange={(slug) => {
                setModelSlug(slug);
                clear("modelSlug");
              }}
            />
          </Field>

          <Field label={t("date")} htmlFor={`${id}-date`} required error={errors.date}>
            <Input
              {...field("date")}
              type="date"
              required
              min={range.min}
              max={range.max}
              value={date}
              onChange={(e) => pickDate(e.target.value)}
            />
          </Field>
          <Field label={t("timeslot")} htmlFor={`${id}-timeslot`} required error={errors.timeslot}>
            <NativeSelect
              {...field("timeslot")}
              required
              value={timeslot}
              onChange={(e) => {
                setTimeslot(e.target.value);
                clear("timeslot");
              }}
            >
              <option value="" disabled>
                {t("choose")}
              </option>
              {timeslots.map((s) => (
                <option key={s} value={s} disabled={slotPassed(date, s)}>
                  {s.replace("-", " - ")}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("fullName")} htmlFor={`${id}-fullName`} required error={errors.fullName}>
            <Input
              {...field("fullName")}
              required
              autoComplete="name"
              defaultValue={user?.name ?? ""}
            />
          </Field>
          <Field label={t("phone")} htmlFor={`${id}-phone`} required error={errors.phone}>
            <Input
              {...field("phone")}
              required
              type="tel"
              autoComplete="tel"
              defaultValue={user?.phone ?? ""}
            />
          </Field>
          <Field label={t("email")} htmlFor={`${id}-email`} error={errors.email}>
            <Input
              {...field("email")}
              type="email"
              autoComplete="email"
              defaultValue={user?.email ?? ""}
            />
          </Field>
          <Field
            label={t("province")}
            htmlFor={`${id}-provinceCode`}
            required
            error={errors.provinceCode}
          >
            <NativeSelect
              {...field("provinceCode")}
              required
              value={province}
              onChange={(e) => {
                setProvince(e.target.value);
                clear("provinceCode");
              }}
            >
              <option value="" disabled>
                {t("choose")}
              </option>
              {provinces.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field
            label={td("address")}
            htmlFor={`${id}-address`}
            error={errors.address}
            hint={td("addressHint")}
          >
            <Input
              {...field("address")}
              aria-describedby={`${id}-address-msg`}
              autoComplete="street-address"
            />
          </Field>
          <Field label={td("staffCode")} htmlFor={`${id}-staffCode`} error={errors.staffCode}>
            <Input {...field("staffCode")} />
          </Field>
          <Field
            label={t("note")}
            htmlFor={`${id}-note`}
            error={errors.note}
            className="sm:col-span-2"
          >
            <Textarea {...field("note")} rows={2} className="min-h-20" />
          </Field>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <div>
            <CheckboxField
              id={`${id}-consent`}
              checked={consent}
              aria-invalid={!!errors.consent || undefined}
              aria-describedby={errors.consent ? `${id}-consent-msg` : undefined}
              onCheckedChange={(c) => {
                setConsent(c === true);
                clear("consent");
              }}
              label={
                <>
                  {td.rich("consent", {
                    link: (chunks) => (
                      <Link
                        href="/chinh-sach-bao-mat"
                        target="_blank"
                        className="text-brand underline"
                      >
                        {chunks}
                      </Link>
                    ),
                  })}
                  <span className="ml-0.5 text-danger">*</span>
                </>
              }
            />
            <FieldError id={`${id}-consent-msg`} message={errors.consent} />
          </div>
          <CheckboxField
            id={`${id}-newsletter`}
            checked={newsletter}
            onCheckedChange={(c) => setNewsletter(c === true)}
            label={td("newsletter")}
          />
          <FormError message={formError} />
          <Button type="submit" loading={pending} block>
            {td("title")}
          </Button>
        </div>

        <p className="mt-4 text-center text-sm text-body">
          {td("hotline")}{" "}
          <a href={contact.hotline.href} className="font-semibold text-brand hover:underline">
            {contact.hotline.label}
          </a>
        </p>
      </form>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-xs text-danger">
      {message}
    </p>
  );
}
