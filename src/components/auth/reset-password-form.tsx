"use client";

import { useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuthErrors } from "./auth-dialog";
import { useAuth } from "./auth-provider";

export function ResetPasswordForm() {
  const t = useTranslations("Auth.reset");
  const token = useSearchParams().get("token");
  const { openAuth } = useAuth();
  const { message, fieldErrors } = useAuthErrors();
  const id = useId();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setPending(true);
    const res = await api("/auth/reset-password", {
      method: "POST",
      json: { token, password: v.password, confirmPassword: v.confirmPassword },
    });
    setPending(false);
    if (res.ok) return setDone(true);
    setErrors(fieldErrors(res.error));
    setFormError(res.error.fields ? undefined : message(res.error.code));
  }

  if (done) {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-ink">
          <CheckCircle2 className="size-7 text-success" aria-hidden />
          {t("title")}
        </h1>
        <p className="text-body">{t("success")}</p>
        <Button onClick={() => openAuth("login")}>{t("goLogin")}</Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-ink">{t("title")}</h1>
      <p className="text-sm text-muted">{t("description")}</p>
      {(!token || formError) && (
        <p role="alert" className="rounded-sm bg-danger/10 px-3 py-2 text-sm text-danger">
          {formError ?? t("missingToken")}
        </p>
      )}
      <Field label={t("password")} htmlFor={`${id}-password`} required error={errors.password}>
        <Input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete="new-password"
          required
          disabled={!token}
          aria-invalid={!!errors.password || undefined}
        />
      </Field>
      <Field
        label={t("confirmPassword")}
        htmlFor={`${id}-confirm`}
        required
        error={errors.confirmPassword}
      >
        <Input
          id={`${id}-confirm`}
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          disabled={!token}
          aria-invalid={!!errors.confirmPassword || undefined}
        />
      </Field>
      <Button type="submit" block loading={pending} disabled={!token}>
        {t("submit")}
      </Button>
    </form>
  );
}
