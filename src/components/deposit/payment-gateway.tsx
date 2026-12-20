"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CreditCard, LogIn } from "lucide-react";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatVnd } from "@/lib/format";
import type { OrderOut } from "./types";
import { useOrder } from "./use-order";

/** Đồng hồ đếm ngược mm:ss đến hạn thanh toán. */
function useCountdown(until?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [until]);
  if (!until) return null;
  const left = Math.max(0, Math.floor((new Date(until).getTime() - now) / 1000));
  return `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
}

/** Cổng thanh toán giả lập (F-20): hai nút Thành công / Thất bại, rồi sang trang kết quả. */
export function PaymentGateway() {
  const t = useTranslations("Deposit");
  const locale = useLocale() as "vi" | "en";
  const code = useParams<{ code: string }>().code;
  const router = useRouter();
  const { openAuth } = useAuth();
  const { message } = useAuthErrors();
  const { order, error, loading, needsLogin } = useOrder(code);
  const countdown = useCountdown(order?.status === "pending" ? order.expiresAt : undefined);
  const [pending, setPending] = useState<"success" | "failure" | null>(null);
  const [payError, setPayError] = useState<string>();
  const resultHref = `/dat-coc/ket-qua?code=${encodeURIComponent(code)}`;

  async function pay(outcome: "success" | "failure") {
    setPending(outcome);
    const res = await api<OrderOut>(`/orders/${encodeURIComponent(code)}/mock-payment`, {
      method: "POST",
      json: { outcome },
    });
    // Next giữ state của trang đã rời (Activity) để quay lại nhanh: luôn mở khoá nút trước khi chuyển trang
    setPending(null);
    if (res.ok || res.error.code === "orderNotPending") {
      router.replace(resultHref);
      return;
    }
    setPayError(message(res.error.code));
  }

  return (
    <div className="flex flex-col gap-6 rounded-sm border border-line p-6 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-brand-50 text-brand">
          <CreditCard className="size-5" aria-hidden />
        </span>
        <h1 className="text-xl font-semibold text-ink">{t("gateway.title")}</h1>
      </div>
      <p className="text-sm text-muted">{t("gateway.description")}</p>

      {loading && <div className="h-40 animate-pulse rounded-sm bg-surface" aria-busy />}

      {needsLogin && (
        <Button onClick={() => openAuth("login")} className="self-start">
          <LogIn aria-hidden />
          {t("login")}
        </Button>
      )}

      {error && (
        <p role="alert" className="rounded-sm bg-danger/10 px-3 py-2 text-sm text-danger">
          {message(error.code)}
        </p>
      )}

      {order && (
        <>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
            <dt className="text-muted">{t("gateway.order")}</dt>
            <dd className="text-right font-mono font-medium text-ink">{order.code}</dd>
            <dt className="text-muted">{t("model")}</dt>
            <dd className="text-right text-ink">
              {order.model.name} {order.variant.name}
            </dd>
            <dt className="text-muted">{t("gateway.method")}</dt>
            <dd className="text-right text-ink">
              {order.paymentMethod
                ? t(`methods.${order.paymentMethod as "atm" | "card" | "qr"}`)
                : "—"}
            </dd>
            <dt className="text-muted">{t("gateway.amount")}</dt>
            <dd className="text-right text-xl font-semibold text-brand">
              {formatVnd(order.depositAmount, locale)}
            </dd>
          </dl>

          {order.status === "pending" ? (
            <>
              {countdown && (
                <p className="text-sm text-muted" aria-live="off">
                  {t("gateway.expiresIn", { time: countdown })}
                </p>
              )}
              {payError && (
                <p role="alert" className="text-sm text-danger">
                  {payError}
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  loading={pending === "success"}
                  disabled={!!pending}
                  onClick={() => void pay("success")}
                >
                  {t("gateway.success")}
                </Button>
                <Button
                  variant="secondary"
                  loading={pending === "failure"}
                  disabled={!!pending}
                  onClick={() => void pay("failure")}
                >
                  {t("gateway.failure")}
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-body">{t("gateway.notPending")}</p>
              <Button asChild variant="outline">
                <Link href={resultHref}>{t("gateway.viewResult")}</Link>
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
