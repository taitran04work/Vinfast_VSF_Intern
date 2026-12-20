"use client";

import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { CalendarCheck, CarFront } from "lucide-react";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { components } from "@/lib/api/schema";
import { LoginPrompt } from "./login-prompt";
import { useApiData } from "./use-api-data";

type MyVehicle = components["schemas"]["MyVehicleOut"];

/** Xe của tôi (F-40): xe từ đơn đã thanh toán, lịch bảo dưỡng tiếp theo, nút đặt lịch dịch vụ. */
export function MyVehicles() {
  const t = useTranslations("Account.vehicles");
  const format = useFormatter();
  const { message } = useAuthErrors();
  const { data, error, loading, needsLogin } = useApiData<MyVehicle[]>("/me/vehicles");

  if (needsLogin) return <LoginPrompt />;
  if (loading) return <div className="h-56 animate-pulse rounded-sm bg-surface" aria-busy />;
  if (error) return <p className="text-danger">{message(error.code)}</p>;
  if (!data?.length) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-sm border border-dashed border-line px-6 py-14 text-center">
        <CarFront className="size-20 text-line-strong" strokeWidth={1} aria-hidden />
        <p className="text-lg font-semibold text-ink">{t("empty")}</p>
        <p className="text-sm text-muted">{t("emptyText")}</p>
        <Button asChild>
          <Link href="/dat-coc/o-to">{t("reserve")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {data.map((v) => (
        <li
          key={v.orderCode}
          className="grid gap-5 rounded-sm border border-line p-5 sm:grid-cols-[12rem_1fr]"
        >
          <div className="relative aspect-[4/3] rounded-sm bg-surface">
            {v.model.image && (
              <Image
                src={v.model.image}
                alt={v.model.name}
                fill
                sizes="12rem"
                className="object-contain p-2"
              />
            )}
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                {v.model.name} {v.variant.name}
              </h2>
              <p className="flex items-center gap-2 text-sm text-muted">
                <span
                  className="size-3 rounded-full border border-black/10"
                  style={{ background: v.extColor.hex }}
                />
                {v.extColor.name}
              </p>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">{t("order")}</dt>
              <dd className="font-mono text-ink">{v.orderCode}</dd>
              <dt className="text-muted">{t("paidAt")}</dt>
              <dd className="text-ink">{format.dateTime(new Date(v.paidAt), "short")}</dd>
              <dt className="text-muted">{t("showroom")}</dt>
              <dd className="text-ink">{v.showroom.name}</dd>
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm bg-surface px-4 py-3">
              <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
                <CalendarCheck className="size-4 text-brand" aria-hidden />
                {t("nextMaintenance")}:{" "}
                <strong>
                  {format.dateTime(new Date(`${v.nextMaintenance}T00:00:00`), "short")}
                </strong>
                <Badge tone={v.maintenanceBooked ? "success" : "neutral"}>
                  {v.maintenanceBooked ? t("booked") : t("suggested")}
                </Badge>
              </p>
              <Button asChild size="sm" variant="outline">
                <Link href={`/dat-lich-dich-vu?model=${v.model.slug}`}>{t("bookService")}</Link>
              </Button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
