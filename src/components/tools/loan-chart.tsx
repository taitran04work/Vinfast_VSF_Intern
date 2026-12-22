"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatNumber, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Cặp màu đã kiểm tra phân biệt được với người mù màu, tương phản >= 3:1 trên nền trắng */
const PRINCIPAL = "bg-brand";
const INTEREST = "bg-[#eb6834]";

export type LoanBar = {
  /** Nhãn ngắn dưới cột */
  label: string;
  /** Tên đầy đủ trong khung chi tiết */
  name: string;
  payment: number;
  principal: number;
  /** Lãi khách trả, đã trừ phần VinFast hỗ trợ */
  interest: number;
};

/**
 * Cột chồng gốc + lãi khách trả theo năm hoặc theo tháng. Tổng ghi trên đầu cột; chi tiết hiện khi
 * rê chuột, chạm hoặc focus. Mọi số liệu cũng có trong bảng lịch trả nợ bên dưới.
 */
export function LoanChart({
  title,
  note,
  bars,
  max,
  onSelect,
}: {
  title: string;
  note: string;
  bars: LoanBar[];
  /** Mức cao nhất của trục; truyền cùng một giá trị để so được giữa các năm */
  max: number;
  /** Bấm vào cột (vd. mở 12 tháng của năm đó) */
  onSelect?: (index: number) => void;
}) {
  const t = useTranslations("Tools.loan");
  const locale = useLocale() as "vi" | "en";
  const [active, setActive] = useState<number | null>(null);
  const vnd = (n: number) => formatVnd(n, locale);
  const dense = bars.length > 8;
  const gap = dense ? "gap-1 sm:gap-3" : "gap-2 sm:gap-4";

  return (
    <figure>
      <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <span className="font-semibold text-ink">{title}</span>
        <span className="flex gap-4 text-sm text-body">
          <Legend className={PRINCIPAL} label={t("col.principal")} />
          <Legend className={INTEREST} label={t("youInterest")} />
        </span>
      </figcaption>
      <div className={cn("mt-6 flex h-56 items-stretch border-b border-line-strong", gap)}>
        {bars.map((b, i) => {
          const open = active === i;
          return (
            <button
              key={i}
              type="button"
              aria-label={`${b.name}: ${t("col.payment")} ${vnd(b.payment)}, ${t("col.principal")} ${vnd(b.principal)}, ${t("youInterest")} ${vnd(b.interest)}`}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => {
                setActive(onSelect ? null : i);
                onSelect?.(i);
              }}
              className="relative flex min-w-0 flex-1 flex-col items-center justify-end"
            >
              <span
                className={cn(
                  "mb-1.5 text-ink tabular-nums sm:text-sm",
                  dense ? "text-[10px]" : "text-xs",
                )}
              >
                {formatNumber(b.payment / 1_000_000, locale, b.payment < 100_000_000 ? 1 : 0)}
              </span>
              <span
                className={cn(
                  "flex w-full max-w-10 flex-col gap-0.5 transition-opacity",
                  active !== null && !open && "opacity-50",
                )}
                style={{ height: `${(b.payment / max) * 82}%` }}
              >
                <span
                  className={cn("w-full rounded-t-sm", INTEREST)}
                  style={{ flexGrow: b.interest, flexBasis: 0 }}
                />
                <span
                  className={cn("w-full", PRINCIPAL)}
                  style={{ flexGrow: b.principal, flexBasis: 0 }}
                />
              </span>
              {open && (
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute bottom-4 z-10 grid w-56 gap-1 rounded-sm border border-line bg-white p-3 text-left text-xs text-muted shadow-lg",
                    i < bars.length / 2 ? "left-1/2 ml-6" : "right-1/2 mr-6",
                  )}
                >
                  <span className="text-sm font-semibold text-ink">{b.name}</span>
                  <Tip label={t("col.payment")} value={vnd(b.payment)} />
                  <Tip label={t("col.principal")} value={vnd(b.principal)} />
                  <Tip label={t("youInterest")} value={vnd(b.interest)} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div aria-hidden className={cn("mt-2 flex text-center text-xs text-muted", gap)}>
        {bars.map((b, i) => (
          <span key={i} className="min-w-0 flex-1">
            {b.label}
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">{note}</p>
    </figure>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={cn("size-3 rounded-xs", className)} />
      {label}
    </span>
  );
}

function Tip({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex justify-between gap-2">
      <span>{label}</span>
      <span className="font-semibold whitespace-nowrap text-ink tabular-nums">{value}</span>
    </span>
  );
}
