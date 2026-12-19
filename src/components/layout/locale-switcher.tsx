"use client";

import { Suspense } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Globe } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/** Tên ngôn ngữ viết bằng chính ngôn ngữ đó: người dùng tìm "English" chứ không tìm "Tiếng Anh". */
const nativeName = { vi: "Tiếng Việt", en: "English" } as const;

/**
 * Chuyển vi/en, giữ nguyên trang đang xem: /vi/o-to/vf-8 <-> /en/o-to/vf-8.
 *
 * Đã rà theo ui-ux-pro-max:
 * - Dùng link thật (không phải button + router): mở được tab mới, chạy cả khi JS chưa tải,
 *   máy tìm kiếm đi theo được (deep-linking, nextjs "use next/link").
 * - Vùng bấm tối thiểu 32x32px, cách nhau 8px (web-target-size >= 24px, touch-spacing).
 * - Mỗi link có lang/hrefLang và tên đọc bằng chính ngôn ngữ đó (trình đọc màn hình phát âm đúng).
 * - Ngôn ngữ hiện tại: aria-current="page" + chữ đậm, không chỉ dựa vào màu (color-not-only).
 * - Không prefetch: người dùng hiếm khi đổi ngôn ngữ (nextjs "prefetch strategically").
 * Chưa giữ query string (?modelId=...) khi đổi ngôn ngữ.
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  // usePathname cần Suspense trên trang có param chưa biết lúc build; fallback trỏ về trang chủ
  return (
    <Suspense fallback={<LocaleLinks pathname="/" className={className} />}>
      <CurrentPageLocaleLinks className={className} />
    </Suspense>
  );
}

function CurrentPageLocaleLinks({ className }: { className?: string }) {
  return <LocaleLinks pathname={usePathname()} className={className} />;
}

function LocaleLinks({ pathname, className }: { pathname: string; className?: string }) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale();

  return (
    <nav aria-label={t("label")} className={cn("flex items-center gap-2 text-sm", className)}>
      <Globe className="size-4 text-muted" aria-hidden />
      {routing.locales.map((l) => {
        const active = l === locale;
        return (
          <Link
            key={l}
            href={pathname}
            locale={l}
            prefetch={false}
            lang={l}
            hrefLang={l}
            aria-label={nativeName[l]}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-8 min-w-8 items-center justify-center rounded-xs px-1.5 uppercase transition-colors",
              active
                ? "font-bold text-ink underline decoration-brand decoration-2 underline-offset-4"
                : "text-muted hover:bg-surface hover:text-brand",
            )}
          >
            {l}
          </Link>
        );
      })}
    </nav>
  );
}
