"use client";

import { useId, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Paperclip, Plus } from "lucide-react";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import { useAuth } from "@/components/auth/auth-provider";
import { FormError } from "@/components/booking/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { CatalogLocation, Province } from "@/lib/catalog/types";
import { LoginPrompt } from "./login-prompt";
import { useApiData } from "./use-api-data";

type TicketOut = components["schemas"]["TicketOut"];

const SECTORS = ["car", "scooter", "bus"] as const;
const SUBJECTS = ["service", "charging", "product", "sales", "app", "other"] as const;
const CHANNELS = ["email", "phone", "both"] as const;
// Chủ đề cần chọn địa điểm, khớp SUBJECT_LOCATION_TYPES ở backend/app/schemas/tickets.py
const SUBJECT_LOCATIONS: Partial<Record<(typeof SUBJECTS)[number], string[]>> = {
  service: ["service_car", "service_car_partner", "service_bus", "service_gsm", "service_scooter"],
  charging: ["charging_car", "charging_scooter", "battery_swap"],
};
const MAX_FILE = 5 * 1024 * 1024;
const STATUS_TONE = { new: "brand", in_progress: "warning", closed: "neutral" } as const;

/** Yêu cầu hỗ trợ (F-43): danh sách của tôi và form tạo mới (multipart, 1 file JPG/PNG/PDF ≤ 5 MB). */
export function SupportTickets({
  provinces,
  locations,
}: {
  provinces: Province[];
  locations: CatalogLocation[];
}) {
  const t = useTranslations("Account.support");
  const format = useFormatter();
  const { data, loading, needsLogin, reload } = useApiData<TicketOut[]>("/support-tickets");
  const [creating, setCreating] = useState(false);

  if (needsLogin) return <LoginPrompt />;

  return (
    <div className="flex flex-col gap-6">
      {creating ? (
        <TicketForm
          provinces={provinces}
          locations={locations}
          onCancel={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            toast.success(t("created"));
            void reload();
          }}
        />
      ) : (
        <div>
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" aria-hidden />
            {t("new")}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-sm bg-surface" />
      ) : !data?.length ? (
        <p className="rounded-sm border border-line p-8 text-center text-muted">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((ticket) => (
            <li key={ticket.id} className="rounded-sm border border-line p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{ticket.title}</p>
                  <p className="mt-1 text-sm text-muted">
                    {t(`subjects.${ticket.subject as (typeof SUBJECTS)[number]}`)} ·{" "}
                    {ticket.vehicle} · {format.dateTime(new Date(ticket.createdAt), "short")}
                  </p>
                </div>
                <Badge tone={STATUS_TONE[ticket.status as keyof typeof STATUS_TONE] ?? "neutral"}>
                  {t(`status.${ticket.status as keyof typeof STATUS_TONE}`)}
                </Badge>
              </div>
              <p className="mt-3 text-sm whitespace-pre-line text-body">{ticket.detail}</p>
              {(ticket.location || ticket.hasAttachment) && (
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                  {ticket.location && <span>{ticket.location.name}</span>}
                  {ticket.hasAttachment && (
                    <a
                      href={`/api/v1/support-tickets/${ticket.id}/attachment`}
                      className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                    >
                      <Paperclip className="size-4" aria-hidden />
                      {t("attachment")}
                    </a>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TicketForm({
  provinces,
  locations,
  onCancel,
  onCreated,
}: {
  provinces: Province[];
  locations: CatalogLocation[];
  onCancel: () => void;
  onCreated: () => void;
}) {
  const t = useTranslations("Account.support");
  const tb = useTranslations("Booking");
  const { user } = useAuth();
  const { message, fieldErrors } = useAuthErrors();
  const id = useId();
  const [subject, setSubject] = useState<string>("");
  const [province, setProvince] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);

  const locationTypes = SUBJECT_LOCATIONS[subject as (typeof SUBJECTS)[number]];
  const locationOptions = locationTypes
    ? locations.filter((l) => locationTypes.includes(l.type) && l.provinceCode === province)
    : [];

  const clear = (...keys: string[]) =>
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k))));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get("attachment");
    if (file instanceof File && file.size > MAX_FILE) {
      setErrors({ attachment: message("fileTooLarge") });
      return;
    }
    setPending(true);
    setFormError(undefined);
    const res = await api<TicketOut>("/support-tickets", { method: "POST", form });
    setPending(false);
    if (res.ok) return onCreated();
    const fields = fieldErrors(res.error);
    setErrors(fields);
    setFormError(Object.keys(fields).length ? undefined : message(res.error.code));
  }

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": !!errors[name] || undefined,
    onChange: () => clear(name),
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5 rounded-sm border border-line p-5 sm:p-6"
    >
      <h2 className="text-lg font-semibold text-ink">{t("new")}</h2>
      <Field label={t("title")} htmlFor={`${id}-title`} required error={errors.title}>
        <Input {...field("title")} maxLength={150} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("sector")} htmlFor={`${id}-sector`} error={errors.sector}>
          <NativeSelect {...field("sector")} defaultValue="">
            <option value="">{tb("choose")}</option>
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {t(`sectors.${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("vehicle")} htmlFor={`${id}-vehicle`} required error={errors.vehicle}>
          <Input {...field("vehicle")} maxLength={60} placeholder="VF 8" />
        </Field>
        <Field label={t("subject")} htmlFor={`${id}-subject`} required error={errors.subject}>
          <NativeSelect
            {...field("subject")}
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              clear("subject", "locationSlug");
            }}
          >
            <option value="" disabled>
              {tb("choose")}
            </option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {t(`subjects.${s}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={tb("province")} htmlFor={`${id}-provinceCode`} error={errors.provinceCode}>
          <NativeSelect
            {...field("provinceCode")}
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              clear("provinceCode", "locationSlug");
            }}
          >
            <option value="">{tb("choose")}</option>
            {provinces.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      {locationTypes && (
        <Field
          label={subject === "charging" ? t("station") : t("workshop")}
          htmlFor={`${id}-locationSlug`}
          required
          hint={province ? undefined : t("chooseProvince")}
          error={errors.locationSlug}
        >
          <NativeSelect
            key={`${subject}-${province}`}
            {...field("locationSlug")}
            defaultValue=""
            disabled={!province}
          >
            <option value="" disabled>
              {tb("choose")}
            </option>
            {locationOptions.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <Field label={t("detail")} htmlFor={`${id}-detail`} required error={errors.detail}>
        <Textarea {...field("detail")} rows={5} maxLength={4000} />
      </Field>
      <Field
        label={t("attachment")}
        htmlFor={`${id}-attachment`}
        hint={t("attachmentHint")}
        error={errors.attachment}
      >
        <input
          {...field("attachment")}
          type="file"
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
          className="block w-full text-sm text-body file:mr-3 file:rounded-sm file:border-0 file:bg-surface file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink hover:file:bg-line"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={tb("fullName")} htmlFor={`${id}-fullName`} required error={errors.fullName}>
          <Input {...field("fullName")} autoComplete="name" defaultValue={user?.name ?? ""} />
        </Field>
        <Field label={tb("phone")} htmlFor={`${id}-phone`} required error={errors.phone}>
          <Input
            {...field("phone")}
            type="tel"
            autoComplete="tel"
            defaultValue={user?.phone ?? ""}
          />
        </Field>
        <Field label={tb("email")} htmlFor={`${id}-email`} required error={errors.email}>
          <Input
            {...field("email")}
            type="email"
            autoComplete="email"
            defaultValue={user?.email ?? ""}
          />
        </Field>
        <Field label={t("licensePlate")} htmlFor={`${id}-licensePlate`} error={errors.licensePlate}>
          <Input {...field("licensePlate")} className="uppercase" />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink">
          {t("channel")} <span className="text-danger">*</span>
        </legend>
        <div className="flex flex-wrap gap-5">
          {CHANNELS.map((c) => (
            <label key={c} className="flex items-center gap-2 text-sm text-body">
              <input
                type="radio"
                name="contactChannel"
                value={c}
                defaultChecked={c === "both"}
                className="size-4 accent-brand"
              />
              {t(`channels.${c}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <FormError message={formError} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={pending}>
          {t("submit")}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}
