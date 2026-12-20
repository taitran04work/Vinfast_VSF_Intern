"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import { useAuth, type CurrentUser } from "@/components/auth/auth-provider";
import { FormError } from "@/components/booking/shared";
import { Button } from "@/components/ui/button";
import { RadioCard, RadioGroup } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api, type ApiErrorBody } from "@/lib/api/client";
import { LoginPrompt } from "./login-prompt";

const REASONS = ["tooMany", "notRelevant", "neverSignedUp", "noLongerInterested", "other"] as const;
type Reason = (typeof REASONS)[number];

const values = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form)) as Record<string, string>;

/** Trạng thái gửi form + lỗi theo trường (SPEC §6.6), dùng cho cả 3 form của trang. */
function useFormState() {
  const { message, fieldErrors } = useAuthErrors();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const fail = (error: ApiErrorBody) => {
    const fields = fieldErrors(error);
    setErrors(fields);
    setFormError(Object.keys(fields).length ? undefined : message(error.code));
  };
  const start = () => {
    setPending(true);
    setFormError(undefined);
  };
  const ok = () => {
    setPending(false);
    setErrors({});
  };
  return { pending, setPending, errors, formError, fail, start, ok };
}

const card = "flex flex-col gap-5 rounded-sm border border-line p-5 sm:p-6";

/** Thông tin cá nhân (F-42): hồ sơ, đổi mật khẩu, Email Marketing. */
export function ProfileForms() {
  const { user } = useAuth();
  if (user === null) return <LoginPrompt />;
  if (!user) return <div className="h-96 animate-pulse rounded-sm bg-surface" aria-busy />;
  return (
    <div className="flex flex-col gap-6">
      <ProfileForm key={user.id} user={user} />
      <PasswordForm />
      <NewsletterForm user={user} />
    </div>
  );
}

function ProfileForm({ user }: { user: CurrentUser }) {
  const t = useTranslations("Account.profile");
  const { setUser } = useAuth();
  const id = useId();
  const f = useFormState();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = values(e.currentTarget);
    f.start();
    const res = await api<CurrentUser>("/me", {
      method: "PATCH",
      json: {
        name: v.name,
        phone: v.phone.trim() || null,
        birthDate: v.birthDate || null,
        address: v.address.trim() || null,
      },
    });
    f.setPending(false);
    if (!res.ok) return f.fail(res.error);
    f.ok();
    setUser(res.data);
    toast.success(t("saved"));
  }

  return (
    <form noValidate onSubmit={onSubmit} className={card}>
      <h2 className="text-lg font-semibold text-ink">{t("title")}</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("name")} htmlFor={`${id}-name`} required error={f.errors.name}>
          <Input id={`${id}-name`} name="name" autoComplete="name" defaultValue={user.name} />
        </Field>
        <Field label={t("email")} htmlFor={`${id}-email`}>
          <Input id={`${id}-email`} value={user.email} disabled readOnly />
        </Field>
        <Field label={t("phone")} htmlFor={`${id}-phone`} error={f.errors.phone}>
          <Input
            id={`${id}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            defaultValue={user.phone ?? ""}
            aria-invalid={!!f.errors.phone || undefined}
          />
        </Field>
        <Field label={t("birthDate")} htmlFor={`${id}-birth`} error={f.errors.birthDate}>
          <Input
            id={`${id}-birth`}
            name="birthDate"
            type="date"
            autoComplete="bday"
            defaultValue={user.birthDate ?? ""}
            aria-invalid={!!f.errors.birthDate || undefined}
          />
        </Field>
      </div>
      <Field label={t("address")} htmlFor={`${id}-address`} error={f.errors.address}>
        <Input
          id={`${id}-address`}
          name="address"
          autoComplete="street-address"
          defaultValue={user.address ?? ""}
        />
      </Field>
      <FormError message={f.formError} />
      <Button type="submit" loading={f.pending} className="self-start">
        {t("save")}
      </Button>
    </form>
  );
}

function PasswordForm() {
  const t = useTranslations("Account.profile");
  const id = useId();
  const f = useFormState();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = values(form);
    f.start();
    const res = await api("/auth/change-password", {
      method: "POST",
      json: {
        currentPassword: v.currentPassword,
        newPassword: v.newPassword,
        confirmPassword: v.confirmPassword,
      },
    });
    f.setPending(false);
    if (!res.ok) return f.fail(res.error);
    f.ok();
    form.reset();
    toast.success(t("passwordChanged"));
  }

  const pw = (name: string, label: string, autoComplete: string) => (
    <Field label={label} htmlFor={`${id}-${name}`} required error={f.errors[name]}>
      <Input
        id={`${id}-${name}`}
        name={name}
        type="password"
        autoComplete={autoComplete}
        aria-invalid={!!f.errors[name] || undefined}
      />
    </Field>
  );

  return (
    <form id="doi-mat-khau" noValidate onSubmit={onSubmit} className={`${card} scroll-mt-24`}>
      <h2 className="text-lg font-semibold text-ink">{t("password")}</h2>
      {pw("currentPassword", t("currentPassword"), "current-password")}
      <div className="grid gap-5 sm:grid-cols-2">
        {pw("newPassword", t("newPassword"), "new-password")}
        {pw("confirmPassword", t("confirmPassword"), "new-password")}
      </div>
      <FormError message={f.formError} />
      <Button type="submit" variant="outline" loading={f.pending} className="self-start">
        {t("changePassword")}
      </Button>
    </form>
  );
}

function NewsletterForm({ user }: { user: CurrentUser }) {
  const t = useTranslations("Account.profile");
  const locale = useLocale();
  const { setUser } = useAuth();
  const id = useId();
  const f = useFormState();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState<Reason>("tooMany");
  const [reasonText, setReasonText] = useState("");

  async function save(subscribed: boolean) {
    f.start();
    const res = await api<CurrentUser>("/me/newsletter", {
      method: "PUT",
      json: subscribed
        ? { subscribed, locale }
        : { subscribed, locale, reason, reasonText: reason === "other" ? reasonText : null },
    });
    f.setPending(false);
    if (!res.ok) return f.fail(res.error);
    f.ok();
    setAsking(false);
    setUser(res.data);
    toast.success(subscribed ? t("newsletterOn") : t("newsletterOff"));
  }

  return (
    <section className={card} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-lg font-semibold text-ink">
        {t("newsletter")}
      </h2>
      <p className="text-sm text-body">{user.newsletter ? t("subscribed") : t("notSubscribed")}</p>
      {!user.newsletter && (
        <Button loading={f.pending} onClick={() => void save(true)} className="self-start">
          {t("subscribe")}
        </Button>
      )}
      {user.newsletter && !asking && (
        <Button variant="secondary" onClick={() => setAsking(true)} className="self-start">
          {t("unsubscribe")}
        </Button>
      )}
      {user.newsletter && asking && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-medium text-ink">{t("reasonTitle")}</legend>
          <RadioGroup value={reason} onValueChange={(r) => setReason(r as Reason)}>
            {REASONS.map((r) => (
              <RadioCard key={r} value={r}>
                {t(`reasons.${r}`)}
              </RadioCard>
            ))}
          </RadioGroup>
          {reason === "other" && (
            <Field label={t("reasonText")} htmlFor={`${id}-reason`} error={f.errors.reasonText}>
              <Input
                id={`${id}-reason`}
                maxLength={200}
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
              />
            </Field>
          )}
          <FormError message={f.formError} />
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setAsking(false)}>
              {t("keepSubscription")}
            </Button>
            <Button loading={f.pending} onClick={() => void save(false)}>
              {t("confirmUnsubscribe")}
            </Button>
          </div>
        </fieldset>
      )}
    </section>
  );
}
