"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Mail, Phone } from "lucide-react";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import { useAuth } from "@/components/auth/auth-provider";
import { FormError } from "@/components/booking/shared";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Honeypot } from "@/components/ui/honeypot";
import { Input, Textarea } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type Channel = "email" | "phone";

/** Liên hệ (F-44): chọn kênh gửi mail / gọi lại, nội dung cần hỗ trợ, tuỳ chọn nhận thông báo. */
export function ContactForm() {
  const t = useTranslations("Account.contact");
  const locale = useLocale();
  const { user } = useAuth();
  const { message, fieldErrors } = useAuthErrors();
  const id = useId();
  const [channel, setChannel] = useState<Channel>("email");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-sm border border-line p-8 text-center">
        <CheckCircle2 className="size-12 text-success" aria-hidden />
        <p className="text-lg font-semibold text-ink">{t("success")}</p>
        <Button variant="secondary" onClick={() => setDone(false)}>
          {t("again")}
        </Button>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setPending(true);
    setFormError(undefined);
    const res = await api("/contact", {
      method: "POST",
      json: {
        channel,
        fullName: v.fullName || null,
        email: channel === "email" ? v.email || null : null,
        phone: channel === "phone" ? v.phone || null : null,
        message: v.message ?? "",
        newsletter: v.newsletter === "on",
        website: v.website || null,
        source: window.location.pathname,
        locale,
      },
    });
    setPending(false);
    if (res.ok) {
      setErrors({});
      setDone(true);
      return;
    }
    const fields = fieldErrors(res.error);
    setErrors(fields);
    setFormError(Object.keys(fields).length ? undefined : message(res.error.code));
  }

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": !!errors[name] || undefined,
    onChange: () =>
      setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== name))),
  });

  return (
    <form
      key={user?.id ?? "guest"}
      noValidate
      onSubmit={onSubmit}
      className="relative flex flex-col gap-5 rounded-sm border border-line p-5 sm:p-6"
    >
      <Honeypot />
      <fieldset>
        <legend className="mb-3 text-sm font-medium text-ink">{t("channel")}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["email", "phone"] as const).map((c) => {
            const Icon = c === "email" ? Mail : Phone;
            return (
              <label
                key={c}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-sm border p-4 transition-colors",
                  channel === c ? "border-brand bg-brand-50" : "border-line hover:bg-surface",
                )}
              >
                <input
                  type="radio"
                  name="channelChoice"
                  value={c}
                  checked={channel === c}
                  onChange={() => setChannel(c)}
                  className="sr-only"
                />
                <Icon className="size-5 text-brand" aria-hidden />
                <span className="font-medium text-ink">{t(`channels.${c}`)}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("fullName")} htmlFor={`${id}-fullName`} error={errors.fullName}>
          <Input {...field("fullName")} autoComplete="name" defaultValue={user?.name ?? ""} />
        </Field>
        {channel === "email" ? (
          <Field label={t("email")} htmlFor={`${id}-email`} required error={errors.email}>
            <Input
              {...field("email")}
              type="email"
              autoComplete="email"
              defaultValue={user?.email ?? ""}
            />
          </Field>
        ) : (
          <Field label={t("phone")} htmlFor={`${id}-phone`} required error={errors.phone}>
            <Input
              {...field("phone")}
              type="tel"
              autoComplete="tel"
              defaultValue={user?.phone ?? ""}
            />
          </Field>
        )}
      </div>
      <Field label={t("message")} htmlFor={`${id}-message`} required error={errors.message}>
        <Textarea {...field("message")} rows={5} maxLength={2000} />
      </Field>
      <CheckboxField id={`${id}-newsletter`} name="newsletter" label={t("newsletter")} />
      <FormError message={formError} />
      <div>
        <Button type="submit" loading={pending}>
          {t("submit")}
        </Button>
      </div>
    </form>
  );
}
