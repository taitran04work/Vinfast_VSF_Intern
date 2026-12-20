"use client";

import { useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import type { Province } from "@/lib/catalog/types";
import {
  AccountHint,
  BookingSuccess,
  FormError,
  bookingDateRange,
  useBookingSubmit,
} from "./shared";

export type ModelOption = { slug: string; name: string };

interface Props {
  models: ModelOption[];
  provinces: Province[];
  timeslots: string[];
}

/** Đăng ký lái thử (F-21). Không cần đăng nhập; mẫu xe nhận từ `?model=`. */
export function TestDriveForm({ models, provinces, timeslots }: Props) {
  const t = useTranslations("Booking");
  const tNav = useTranslations("Booking.testDrive");
  const format = useFormatter();
  const params = useSearchParams();
  const { user } = useAuth();
  const id = useId();
  const { submit, pending, errors, clear, formError, done, reset } = useBookingSubmit();
  const [consent, setConsent] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const initialModel = models.some((m) => m.slug === params.get("model"))
    ? params.get("model")!
    : "";
  const range = bookingDateRange();

  if (done) {
    return (
      <BookingSuccess
        title={tNav("success")}
        text={tNav("successText", {
          model: done.model.name,
          date: format.dateTime(new Date(`${done.date}T00:00:00`), "short"),
          timeslot: done.timeslot,
        })}
        onAgain={reset}
      />
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    await submit({
      kind: "test_drive",
      modelSlug: v.modelSlug,
      fullName: v.fullName,
      phone: v.phone,
      email: v.email || null,
      date: v.date,
      timeslot: v.timeslot,
      provinceCode: v.provinceCode,
      address: v.address || null,
      note: v.note || null,
      staffCode: v.staffCode || null,
      newsletter,
      consent,
    });
  }

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": !!errors[name] || undefined,
    onChange: () => clear(name),
  });

  return (
    // key: điền lại họ tên/email/SĐT từ tài khoản khi phiên đăng nhập tải xong
    <form key={user?.id ?? "guest"} noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <AccountHint />
      <Field label={t("fullName")} htmlFor={`${id}-fullName`} required error={errors.fullName}>
        <Input {...field("fullName")} autoComplete="name" defaultValue={user?.name ?? ""} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("phone")} htmlFor={`${id}-phone`} required error={errors.phone}>
          <Input
            {...field("phone")}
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
      </div>
      <Field label={t("model")} htmlFor={`${id}-modelSlug`} required error={errors.modelSlug}>
        <NativeSelect {...field("modelSlug")} defaultValue={initialModel}>
          <option value="" disabled>
            {t("choose")}
          </option>
          {models.map((m) => (
            <option key={m.slug} value={m.slug}>
              {m.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("date")} htmlFor={`${id}-date`} required error={errors.date}>
          <Input {...field("date")} type="date" min={range.min} max={range.max} />
        </Field>
        <Field label={t("timeslot")} htmlFor={`${id}-timeslot`} required error={errors.timeslot}>
          <NativeSelect {...field("timeslot")} defaultValue="">
            <option value="" disabled>
              {t("choose")}
            </option>
            {timeslots.map((s) => (
              <option key={s} value={s}>
                {s.replace("-", " - ")}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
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
            <option key={p.code} value={p.code}>
              {p.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label={tNav("address")} htmlFor={`${id}-address`} error={errors.address}>
        <Input {...field("address")} autoComplete="street-address" />
      </Field>
      <Field label={t("note")} htmlFor={`${id}-note`} error={errors.note}>
        <Textarea {...field("note")} />
      </Field>
      <Field label={tNav("staffCode")} htmlFor={`${id}-staffCode`} error={errors.staffCode}>
        <Input {...field("staffCode")} />
      </Field>
      <CheckboxField
        id={`${id}-newsletter`}
        checked={newsletter}
        onCheckedChange={(c) => setNewsletter(c === true)}
        label={tNav("newsletter")}
      />
      <div className="flex flex-col gap-1">
        <CheckboxField
          id={`${id}-consent`}
          checked={consent}
          aria-invalid={!!errors.consent || undefined}
          onCheckedChange={(c) => {
            setConsent(c === true);
            clear("consent");
          }}
          label={tNav.rich("consent", {
            link: (chunks) => (
              <Link href="/chinh-sach-bao-mat" target="_blank" className="text-brand underline">
                {chunks}
              </Link>
            ),
          })}
        />
        {errors.consent && (
          <p role="alert" className="text-xs text-danger">
            {errors.consent}
          </p>
        )}
      </div>
      <FormError message={formError} />
      <Button type="submit" loading={pending} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}
