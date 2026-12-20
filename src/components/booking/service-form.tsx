"use client";

import { useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import type { CatalogLocation, Province, ServiceGroup } from "@/lib/catalog/types";
import {
  AccountHint,
  BookingSuccess,
  FormError,
  bookingDateRange,
  useBookingSubmit,
} from "./shared";
import type { ModelOption } from "./test-drive-form";

interface Props {
  models: ModelOption[];
  provinces: Province[];
  workshops: CatalogLocation[];
  timeslots: string[];
  groups: ServiceGroup[];
}

/** Đặt lịch dịch vụ bảo dưỡng (F-22): khách hàng, xe, cây dịch vụ 2 cấp, xưởng và thời gian. */
export function ServiceForm({ models, provinces, workshops, timeslots, groups }: Props) {
  const t = useTranslations("Booking");
  const ts = useTranslations("Booking.service");
  const format = useFormatter();
  const locale = useLocale() as "vi" | "en";
  const params = useSearchParams();
  const { user } = useAuth();
  const id = useId();
  const { submit, pending, errors, clear, formError, done, reset } = useBookingSubmit();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [province, setProvince] = useState("");
  const initialModel = models.some((m) => m.slug === params.get("model"))
    ? params.get("model")!
    : "";
  const range = bookingDateRange();
  const provinceOptions = provinces.filter((p) => workshops.some((w) => w.provinceCode === p.code));
  const workshopOptions = workshops.filter((w) => w.provinceCode === province);

  if (done) {
    return (
      <BookingSuccess
        title={ts("success")}
        text={ts("successText", {
          plate: done.licensePlate ?? "",
          date: format.dateTime(new Date(`${done.date}T00:00:00`), "short"),
          timeslot: done.timeslot,
          location: done.location?.name ?? "",
        })}
        onAgain={() => {
          setSelected(new Set());
          reset();
        }}
      />
    );
  }

  function toggle(codes: string[], on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const c of codes) {
        if (on) next.add(c);
        else next.delete(c);
      }
      return next;
    });
    clear("services");
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    await submit({
      kind: "service",
      modelSlug: v.modelSlug,
      fullName: v.fullName,
      phone: v.phone,
      email: v.email || null,
      odoKm: v.odoKm === "" ? null : Number(v.odoKm),
      licensePlate: v.licensePlate,
      services: [...selected],
      provinceCode: v.provinceCode,
      locationSlug: v.locationSlug,
      date: v.date,
      timeslot: v.timeslot,
      note: v.note || null,
    });
  }

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": !!errors[name] || undefined,
    onChange: () => clear(name),
  });
  const section = "flex flex-col gap-5 rounded-sm border border-line p-5 sm:p-6";
  const legend = "mb-1 text-lg font-semibold text-ink";

  return (
    <form key={user?.id ?? "guest"} noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <AccountHint />

      <fieldset className={section}>
        <legend className={legend}>{ts("customer")}</legend>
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
      </fieldset>

      <fieldset className={section}>
        <legend className={legend}>{ts("vehicle")}</legend>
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
          <Field label={ts("odoKm")} htmlFor={`${id}-odoKm`} required error={errors.odoKm}>
            <Input {...field("odoKm")} type="number" inputMode="numeric" min={0} max={1_000_000} />
          </Field>
          <Field
            label={ts("licensePlate")}
            htmlFor={`${id}-licensePlate`}
            required
            hint={ts("licensePlateHint")}
            error={errors.licensePlate}
          >
            <Input {...field("licensePlate")} className="uppercase" />
          </Field>
        </div>
      </fieldset>

      <fieldset className={section} aria-describedby={`${id}-services-msg`}>
        <legend className={legend}>{ts("services")}</legend>
        {groups.map((group) => (
          <div key={group.code} className="flex flex-col gap-3">
            <p className="font-medium text-ink">{group.name[locale]}</p>
            {group.children.map((sub) => {
              const codes = sub.items.map((i) => i.code);
              const count = codes.filter((c) => selected.has(c)).length;
              const state = count === 0 ? false : count === codes.length ? true : "indeterminate";
              return (
                <div key={sub.code} className="flex flex-col gap-2 rounded-sm bg-surface p-4">
                  <label className="flex items-center gap-3 text-sm font-medium text-ink">
                    <Checkbox checked={state} onCheckedChange={(c) => toggle(codes, c === true)} />
                    {sub.name[locale]}
                  </label>
                  <div className="grid gap-2 pl-8 sm:grid-cols-2">
                    {sub.items.map((item) => (
                      <label key={item.code} className="flex items-center gap-3 text-sm text-body">
                        <Checkbox
                          checked={selected.has(item.code)}
                          onCheckedChange={(c) => toggle([item.code], c === true)}
                        />
                        {item.name[locale]}
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        <p
          id={`${id}-services-msg`}
          role={errors.services ? "alert" : undefined}
          className={errors.services ? "text-xs text-danger" : "text-xs text-muted"}
        >
          {errors.services ?? ts("servicesHint")}
        </p>
      </fieldset>

      <fieldset className={section}>
        <legend className={legend}>{ts("workshop")}</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label={t("province")}
            htmlFor={`${id}-provinceCode`}
            required
            error={errors.provinceCode}
          >
            <NativeSelect
              {...field("provinceCode")}
              value={province}
              onChange={(e) => {
                setProvince(e.target.value);
                clear("provinceCode", "locationSlug");
              }}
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
            label={ts("location")}
            htmlFor={`${id}-locationSlug`}
            required
            error={errors.locationSlug}
          >
            <NativeSelect
              key={province}
              {...field("locationSlug")}
              defaultValue=""
              disabled={!province}
            >
              <option value="" disabled>
                {t("choose")}
              </option>
              {workshopOptions.map((w) => (
                <option key={w.slug} value={w.slug}>
                  {w.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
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
        <Field label={t("note")} htmlFor={`${id}-note`} error={errors.note}>
          <Textarea {...field("note")} />
        </Field>
      </fieldset>

      <FormError message={formError} />
      <Button type="submit" loading={pending} className="self-start">
        {t("submit")}
      </Button>
    </form>
  );
}
