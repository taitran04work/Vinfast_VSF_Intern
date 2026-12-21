"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { api, type ApiErrorBody } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import type { CurrentUser } from "./auth-provider";

export type AuthMode = "login" | "register" | "forgot";

type Props = {
  open: boolean;
  mode: AuthMode;
  next?: string;
  onOpenChange: (open: boolean) => void;
  onModeChange: (mode: AuthMode) => void;
  onAuthenticated: (user: CurrentUser) => void;
};

/** Chỉ cho chuyển tới đường dẫn nội bộ (chặn open redirect kiểu //evil.com). */
export const safeNext = (next?: string | null) =>
  next && /^\/(?!\/)/.test(next) ? next : undefined;

/** Dịch lỗi theo trường từ API (SPEC §6.6); mã lạ thì dùng câu chung. */
export function useAuthErrors() {
  const t = useTranslations("Auth.errors");
  // Mã lỗi đến từ API là chuỗi động: kiểm tra có bản dịch (t.has) rồi mới dùng
  type ErrorKey = Parameters<typeof t>[0];
  const message = (code: string) => (t.has(code as ErrorKey) ? t(code as ErrorKey) : t("generic"));
  const fieldErrors = (error: ApiErrorBody) =>
    Object.fromEntries(Object.entries(error.fields ?? {}).map(([k, v]) => [k, message(v)]));
  return { message, fieldErrors };
}

const formValues = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form)) as Record<string, string>;

/** Modal đăng nhập / đăng ký / quên mật khẩu (F-03). Site gốc dùng modal, không phải trang riêng. */
export function AuthDialog({
  open,
  mode,
  next,
  onOpenChange,
  onModeChange,
  onAuthenticated,
}: Props) {
  const t = useTranslations("Auth");
  const router = useRouter();
  const locale = useLocale();

  const done = (user: CurrentUser, message: string) => {
    onAuthenticated(user);
    onOpenChange(false);
    toast.success(message);
    // Tài khoản quản trị không cần trang chủ hay trang tài khoản của khách: vào thẳng /admin
    const target =
      user.role === "admin" && !safeNext(next)?.includes("/admin")
        ? `/${locale}/admin`
        : safeNext(next);
    if (target) router.push(target);
    else router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        {mode === "forgot" ? (
          <ForgotForm onBack={() => onModeChange("login")} />
        ) : (
          <Tabs value={mode} onValueChange={(v) => onModeChange(v as AuthMode)}>
            <DialogTitle className="sr-only">{t(`tabs.${mode}`)}</DialogTitle>
            <TabsList className="mr-8">
              <TabsTrigger value="login">{t("tabs.login")}</TabsTrigger>
              <TabsTrigger value="register">{t("tabs.register")}</TabsTrigger>
            </TabsList>
            <div className="pt-6">
              {mode === "login" ? (
                <LoginForm
                  onForgot={() => onModeChange("forgot")}
                  onSuccess={(u) => done(u, t("login.success"))}
                />
              ) : (
                <RegisterForm onSuccess={(u) => done(u, t("register.success"))} />
              )}
            </div>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-sm bg-danger/10 px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

function LoginForm({
  onForgot,
  onSuccess,
}: {
  onForgot: () => void;
  onSuccess: (user: CurrentUser) => void;
}) {
  const t = useTranslations("Auth.login");
  const { message, fieldErrors } = useAuthErrors();
  const id = useId();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = formValues(e.currentTarget);
    setPending(true);
    const res = await api<CurrentUser>("/auth/login", {
      method: "POST",
      json: { email: v.email, password: v.password, remember: v.remember === "on" },
    });
    setPending(false);
    if (res.ok) return onSuccess(res.data);
    setErrors(fieldErrors(res.error));
    setFormError(res.error.fields ? undefined : message(res.error.code));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <DialogDescription className="mt-0">{t("description")}</DialogDescription>
      <FormError message={formError} />
      <Field label={t("email")} htmlFor={`${id}-email`} required error={errors.email}>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          aria-invalid={!!errors.email || undefined}
        />
      </Field>
      <Field label={t("password")} htmlFor={`${id}-password`} required error={errors.password}>
        <Input
          id={`${id}-password`}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={!!errors.password || undefined}
        />
      </Field>
      <div className="flex items-center justify-between gap-4">
        <CheckboxField id={`${id}-remember`} name="remember" label={t("remember")} />
        <button type="button" onClick={onForgot} className="text-sm text-brand hover:underline">
          {t("forgot")}
        </button>
      </div>
      <Button type="submit" block loading={pending}>
        {t("submit")}
      </Button>
    </form>
  );
}

function RegisterForm({ onSuccess }: { onSuccess: (user: CurrentUser) => void }) {
  const t = useTranslations("Auth.register");
  const locale = useLocale();
  const { message, fieldErrors } = useAuthErrors();
  const id = useId();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = formValues(e.currentTarget);
    setPending(true);
    const res = await api<CurrentUser>("/auth/register", {
      method: "POST",
      json: {
        name: v.name,
        email: v.email,
        password: v.password,
        confirmPassword: v.confirmPassword,
        consent: v.consent === "on",
        newsletter: v.newsletter === "on",
        locale,
      },
    });
    setPending(false);
    if (res.ok) return onSuccess(res.data);
    setErrors(fieldErrors(res.error));
    setFormError(res.error.fields ? undefined : message(res.error.code));
  }

  const input = (name: string, props: React.ComponentProps<typeof Input>) => (
    <Input
      id={`${id}-${name}`}
      name={name}
      required
      aria-invalid={!!errors[name] || undefined}
      {...props}
    />
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <DialogDescription className="mt-0">{t("description")}</DialogDescription>
      <FormError message={formError} />
      <Field label={t("name")} htmlFor={`${id}-name`} required error={errors.name}>
        {input("name", { autoComplete: "name" })}
      </Field>
      <Field label={t("email")} htmlFor={`${id}-email`} required error={errors.email}>
        {input("email", { type: "email", autoComplete: "email", inputMode: "email" })}
      </Field>
      <Field
        label={t("password")}
        htmlFor={`${id}-password`}
        required
        hint={t("passwordHint")}
        error={errors.password}
      >
        {input("password", { type: "password", autoComplete: "new-password" })}
      </Field>
      <Field
        label={t("confirmPassword")}
        htmlFor={`${id}-confirmPassword`}
        required
        error={errors.confirmPassword}
      >
        {input("confirmPassword", { type: "password", autoComplete: "new-password" })}
      </Field>
      <div className="flex flex-col gap-1.5">
        <CheckboxField
          id={`${id}-consent`}
          name="consent"
          aria-invalid={!!errors.consent || undefined}
          label={t.rich("consent", {
            link: (chunks) => (
              <Link href="/dieu-khoan#bao-ve-du-lieu" className="text-brand hover:underline">
                {chunks}
              </Link>
            ),
          })}
        />
        {errors.consent && (
          <p role="alert" className="pl-8 text-xs text-danger">
            {errors.consent}
          </p>
        )}
      </div>
      <CheckboxField id={`${id}-newsletter`} name="newsletter" label={t("newsletter")} />
      <Button type="submit" block loading={pending}>
        {t("submit")}
      </Button>
    </form>
  );
}

function ForgotForm({ onBack }: { onBack: () => void }) {
  const t = useTranslations("Auth.forgot");
  const locale = useLocale();
  const { message, fieldErrors } = useAuthErrors();
  const id = useId();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [sent, setSent] = useState<{ resetUrl: string | null } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = formValues(e.currentTarget);
    setPending(true);
    const res = await api<{ resetUrl: string | null }>("/auth/forgot-password", {
      method: "POST",
      json: { email: v.email, locale },
    });
    setPending(false);
    if (res.ok) return setSent(res.data);
    setErrors(fieldErrors(res.error));
    setFormError(res.error.fields ? undefined : message(res.error.code));
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <DialogTitle className="flex items-center gap-2">
          <CheckCircle2 className="size-6 text-success" aria-hidden />
          {t("sentTitle")}
        </DialogTitle>
        <DialogDescription>{t("sent")}</DialogDescription>
        {sent.resetUrl && (
          <div className="rounded-sm border border-dashed border-line-strong bg-surface p-3 text-sm">
            <p className="text-muted">{t("demoNote")}</p>
            <a
              href={sent.resetUrl}
              className="mt-1 inline-block font-semibold text-brand hover:underline"
            >
              {t("demoLink")}
            </a>
          </div>
        )}
        <Button variant="outline" onClick={onBack}>
          {t("back")}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <DialogTitle>{t("title")}</DialogTitle>
      <DialogDescription>{t("description")}</DialogDescription>
      <FormError message={formError} />
      <Field label={t("email")} htmlFor={`${id}-email`} required error={errors.email}>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          aria-invalid={!!errors.email || undefined}
        />
      </Field>
      <Button type="submit" block loading={pending}>
        {t("submit")}
      </Button>
      <button type="button" onClick={onBack} className="text-sm text-brand hover:underline">
        {t("back")}
      </button>
    </form>
  );
}
