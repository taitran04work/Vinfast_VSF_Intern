"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, LogIn } from "lucide-react";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

export type BookingOut = components["schemas"]["BookingOut"];

const MAX_BOOKING_DAYS = 60; // khớp schemas/common.py

/** Ngày theo giờ Việt Nam dạng yyyy-mm-dd (API cũng kiểm tra theo giờ Việt Nam). */
export function vnDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(d);
}

export const bookingDateRange = () => ({ min: vnDate(0), max: vnDate(MAX_BOOKING_DAYS) });

/** Gửi POST /bookings, trả lỗi theo trường đã dịch (SPEC §6.6). */
export function useBookingSubmit() {
  const { message, fieldErrors } = useAuthErrors();
  const locale = useLocale();
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [done, setDone] = useState<BookingOut>();

  /** Trả tên các trường API báo lỗi; rỗng khi thành công hoặc lỗi chung (formError) */
  async function submit(body: Record<string, unknown>): Promise<string[]> {
    setPending(true);
    setFormError(undefined);
    const res = await api<BookingOut>("/bookings", { method: "POST", json: { ...body, locale } });
    setPending(false);
    if (res.ok) {
      setErrors({});
      setDone(res.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return [];
    }
    const fields = fieldErrors(res.error);
    setErrors(fields);
    setFormError(Object.keys(fields).length ? undefined : message(res.error.code));
    return Object.keys(fields);
  }

  /** Lỗi kiểm tra ngay ở trình duyệt: tên trường -> mã lỗi, cùng mã với API */
  function fail(codes: Record<string, string>) {
    setFormError(undefined);
    setErrors(Object.fromEntries(Object.entries(codes).map(([k, v]) => [k, message(v)])));
  }

  const clear = (...keys: string[]) =>
    setErrors((e) => {
      const rest = { ...e };
      for (const k of keys) delete rest[k];
      return rest;
    });

  return {
    submit,
    fail,
    pending,
    errors,
    clear,
    formError,
    done,
    reset: () => setDone(undefined),
  };
}

export function BookingSuccess({
  title,
  text,
  onAgain,
}: {
  title: string;
  text: string;
  onAgain: () => void;
}) {
  const t = useTranslations("Booking");
  const { user } = useAuth();
  return (
    <div className="flex flex-col items-center gap-5 rounded-sm border border-line p-8 text-center">
      <CheckCircle2 className="size-14 text-success" aria-hidden />
      <h2 className="text-2xl font-semibold text-ink">{title}</h2>
      <p className="max-w-md text-body">{text}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {user && (
          <Button asChild>
            <Link href="/tai-khoan/lich-su-giao-dich">{t("viewHistory")}</Link>
          </Button>
        )}
        <Button variant="secondary" onClick={onAgain}>
          {t("again")}
        </Button>
      </div>
    </div>
  );
}

/** Nhắc đăng nhập để lịch hiện trong tài khoản (không bắt buộc). */
export function AccountHint() {
  const t = useTranslations("Booking");
  const { user, openAuth } = useAuth();
  if (user === undefined) return null;
  if (user) return <p className="text-sm text-muted">{t("loggedInHint")}</p>;
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
      {t("guestHint")}
      <button
        type="button"
        onClick={() => openAuth("login")}
        className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
      >
        <LogIn className="size-4" aria-hidden />
        {t("login")}
      </button>
    </p>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-sm bg-danger/10 px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}
