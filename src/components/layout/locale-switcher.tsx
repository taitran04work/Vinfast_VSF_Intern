"use client";

import { useTransition } from "react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Globe } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/**
 * Nút chuyển vi/en. Giữ nguyên trang đang xem: /vi/o-to/vf-8 <-> /en/o-to/vf-8.
 * Dạng 2 nút "VI | EN" để đặt trong header (T-04).
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [isPending, startTransition] = useTransition();

  function switchTo(next: AppLocale) {
    if (next === locale) return;
    startTransition(() => {
      // @ts-expect-error -- pathname + params hiện tại luôn hợp lệ với route đang mở
      router.replace({ pathname, params }, { locale: next, scroll: false });
    });
  }

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn("flex items-center gap-1 text-sm", isPending && "opacity-60", className)}
    >
      <Globe className="mr-1 size-4 text-muted" aria-hidden />
      {routing.locales.map((l, i) => (
        <span key={l} className="flex items-center gap-1">
          {i > 0 && (
            <span className="text-line-strong" aria-hidden>
              |
            </span>
          )}
          <button
            type="button"
            onClick={() => switchTo(l)}
            aria-current={l === locale ? "true" : undefined}
            title={t(l)}
            className={cn(
              "uppercase transition-colors",
              l === locale ? "font-semibold text-ink" : "text-muted hover:text-brand",
            )}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}
