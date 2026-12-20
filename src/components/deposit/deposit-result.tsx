"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Clock, LogIn, XCircle } from "lucide-react";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api/client";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { OrderOut } from "./types";
import { useOrder } from "./use-order";

const ICONS = {
  paid: { Icon: CheckCircle2, className: "text-success" },
  failed: { Icon: XCircle, className: "text-danger" },
  pending: { Icon: Clock, className: "text-brand" },
  cancelled: { Icon: XCircle, className: "text-muted" },
} as const;
type Status = keyof typeof ICONS;

/** Kết quả đặt cọc: trạng thái đọc từ GET /orders/{code} (SPEC §6.8 mục 7). */
export function DepositResult() {
  const t = useTranslations("Deposit.result");
  const tDeposit = useTranslations("Deposit");
  const locale = useLocale() as "vi" | "en";
  const code = useSearchParams().get("code");
  const router = useRouter();
  const { openAuth } = useAuth();
  const { message } = useAuthErrors();
  const { order, error, loading, needsLogin } = useOrder(code);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string>();

  async function retry() {
    if (!order) return;
    setRetrying(true);
    const res = await api<OrderOut>(`/orders/${encodeURIComponent(order.code)}/retry`, {
      method: "POST",
    });
    setRetrying(false);
    if (res.ok) {
      router.push(`/dat-coc/thanh-toan/${order.code}`);
      return;
    }
    setRetryError(message(res.error.code));
  }

  if (!code) return <p className="text-body">{message("notFound")}</p>;
  if (loading) return <div className="h-48 animate-pulse rounded-sm bg-surface" aria-busy />;
  if (needsLogin) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-body">{t("loginToView")}</p>
        <Button onClick={() => openAuth("login")}>
          <LogIn aria-hidden />
          {tDeposit("login")}
        </Button>
      </div>
    );
  }
  if (error || !order) {
    return (
      <p role="alert" className="text-danger">
        {message(error?.code ?? "generic")}
      </p>
    );
  }

  const status = order.status as Status;
  const { Icon, className } = ICONS[status] ?? ICONS.cancelled;
  const newOrderHref = order.model.slug
    ? `/dat-coc/o-to?model=${encodeURIComponent(order.model.slug)}`
    : "/dat-coc/o-to";

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <Icon className={cn("size-16", className)} aria-hidden />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-ink">{t(status)}</h1>
        <p className="text-body">{t(`${status}Text`)}</p>
      </div>
      <dl className="grid w-full grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-sm border border-line p-5 text-left text-sm">
        <dt className="text-muted">{t("code")}</dt>
        <dd className="text-right font-mono font-medium text-ink">{order.code}</dd>
        <dt className="text-muted">{tDeposit("model")}</dt>
        <dd className="text-right text-ink">
          {order.model.name} {order.variant.name}
        </dd>
        <dt className="text-muted">{tDeposit("showroom")}</dt>
        <dd className="text-right text-ink">{order.showroom.name}</dd>
        <dt className="text-muted">{tDeposit("total")}</dt>
        <dd className="text-right text-ink">{formatVnd(order.totalPrice, locale)}</dd>
        <dt className="text-muted">{tDeposit("deposit")}</dt>
        <dd className="text-right font-semibold text-brand">
          {formatVnd(order.depositAmount, locale)}
        </dd>
      </dl>
      {retryError && (
        <p role="alert" className="text-sm text-danger">
          {retryError}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {status === "failed" && (
          <Button loading={retrying} onClick={() => void retry()}>
            {t("retry")}
          </Button>
        )}
        {status === "pending" && (
          <Button asChild>
            <Link href={`/dat-coc/thanh-toan/${order.code}`}>{t("continuePay")}</Link>
          </Button>
        )}
        {status === "paid" && (
          <Button asChild>
            <Link href="/tai-khoan/lich-su-giao-dich">{t("history")}</Link>
          </Button>
        )}
        {status === "cancelled" && (
          <Button asChild>
            <Link href={newOrderHref}>{t("newOrder")}</Link>
          </Button>
        )}
        <Button asChild variant="secondary">
          <Link href="/">{t("home")}</Link>
        </Button>
      </div>
    </div>
  );
}
