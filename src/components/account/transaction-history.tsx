"use client";

import { useLocale, useFormatter, useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import type { BookingOut } from "@/components/booking/shared";
import type { OrderOut } from "@/components/deposit/types";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { formatVnd } from "@/lib/format";
import { LoginPrompt } from "./login-prompt";
import { useApiData } from "./use-api-data";

type Tone = "neutral" | "brand" | "success" | "warning" | "danger";
const ORDER_TONE: Record<string, Tone> = {
  pending: "warning",
  paid: "success",
  failed: "danger",
  cancelled: "neutral",
};
const BOOKING_TONE: Record<string, Tone> = {
  new: "brand",
  confirmed: "success",
  done: "neutral",
  cancelled: "neutral",
};

/** Lịch sử giao dịch (F-41): tab đơn đặt cọc / lái thử / dịch vụ. */
export function TransactionHistory() {
  const t = useTranslations("Account.history");
  const format = useFormatter();
  const locale = useLocale() as "vi" | "en";
  const { message } = useAuthErrors();
  const orders = useApiData<OrderOut[]>("/orders");
  const bookings = useApiData<BookingOut[]>("/bookings");
  const day = (iso: string) => format.dateTime(new Date(iso), "short");
  const bookingDay = (d: string) => day(`${d}T00:00:00`);
  // Trạng thái từ API là chuỗi: chỉ dịch khi có bản dịch
  type Key = Parameters<typeof t>[0];
  const label = (key: string, fallback: string) => (t.has(key as Key) ? t(key as Key) : fallback);
  const orderStatus = (s: string) => label(`orderStatus.${s}`, s);
  const bookingStatus = (s: string) => label(`bookingStatus.${s}`, s);

  if (orders.needsLogin) return <LoginPrompt />;

  const testDrives = bookings.data?.filter((b) => b.kind === "test_drive") ?? [];
  const services = bookings.data?.filter((b) => b.kind === "service") ?? [];
  const skeleton = <div className="h-40 animate-pulse rounded-sm bg-surface" aria-busy />;
  const empty = (text: string) => (
    <p className="rounded-sm border border-dashed border-line px-6 py-10 text-center text-muted">
      {text}
    </p>
  );
  const th = "px-4 py-3 text-left font-medium text-muted";
  const td = "px-4 py-3 text-ink";

  return (
    <Tabs defaultValue="orders">
      <TabsList>
        <TabsTrigger value="orders">{t("tabs.orders")}</TabsTrigger>
        <TabsTrigger value="testDrives">{t("tabs.testDrives")}</TabsTrigger>
        <TabsTrigger value="services">{t("tabs.services")}</TabsTrigger>
      </TabsList>

      <TabsContent value="orders" className="pt-5">
        {orders.loading ? (
          skeleton
        ) : orders.error ? (
          <p className="text-danger">{message(orders.error.code)}</p>
        ) : !orders.data?.length ? (
          empty(t("emptyOrders"))
        ) : (
          <div className="overflow-x-auto rounded-sm border border-line">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="bg-surface">
                <tr>
                  <th className={th}>{t("code")}</th>
                  <th className={th}>{t("vehicle")}</th>
                  <th className={th}>{t("date")}</th>
                  <th className={`${th} text-right`}>{t("deposit")}</th>
                  <th className={th}>{t("status")}</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.data.map((o) => (
                  <tr key={o.code} className="relative hover:bg-surface/60">
                    <td className={`${td} font-mono`}>
                      {/* Cả dòng bấm được: link phủ lên dòng (after:absolute) */}
                      <Link
                        href={`/dat-coc/ket-qua?code=${encodeURIComponent(o.code)}`}
                        className="after:absolute after:inset-0 hover:text-brand"
                      >
                        {o.code}
                      </Link>
                    </td>
                    <td className={td}>
                      {o.model.name} {o.variant.name}
                    </td>
                    <td className={td}>{day(o.createdAt)}</td>
                    <td className={`${td} text-right`}>{formatVnd(o.depositAmount, locale)}</td>
                    <td className={td}>
                      <Badge tone={ORDER_TONE[o.status] ?? "neutral"}>
                        {orderStatus(o.status)}
                      </Badge>
                    </td>
                    <td className="pr-3 text-muted">
                      <ChevronRight className="size-4" aria-hidden />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </TabsContent>

      {(
        [
          ["testDrives", testDrives, t("emptyTestDrives")],
          ["services", services, t("emptyServices")],
        ] as const
      ).map(([value, list, emptyText]) => (
        <TabsContent key={value} value={value} className="pt-5">
          {bookings.loading ? (
            skeleton
          ) : bookings.error ? (
            <p className="text-danger">{message(bookings.error.code)}</p>
          ) : !list.length ? (
            empty(emptyText)
          ) : (
            <div className="overflow-x-auto rounded-sm border border-line">
              <table className="w-full min-w-[40rem] text-sm">
                <thead className="bg-surface">
                  <tr>
                    <th className={th}>{t("vehicle")}</th>
                    <th className={th}>{t("date")}</th>
                    <th className={th}>{t("timeslot")}</th>
                    <th className={th}>{value === "services" ? t("place") : t("status")}</th>
                    {value === "services" && <th className={th}>{t("plate")}</th>}
                    {value === "services" && <th className={th}>{t("status")}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.map((b) => (
                    <tr key={b.id}>
                      <td className={td}>{b.model.name}</td>
                      <td className={td}>{bookingDay(b.date)}</td>
                      <td className={td}>{b.timeslot.replace("-", " - ")}</td>
                      {value === "services" && <td className={td}>{b.location?.name ?? "—"}</td>}
                      {value === "services" && (
                        <td className={`${td} font-mono`}>{b.licensePlate ?? "—"}</td>
                      )}
                      <td className={td}>
                        <Badge tone={BOOKING_TONE[b.status] ?? "neutral"}>
                          {bookingStatus(b.status)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}
