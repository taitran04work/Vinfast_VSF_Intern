"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useScrollSpy } from "@/hooks/use-scroll-spy";
import { cn } from "@/lib/utils";

export type ListingNavItem = { id: string; key: "products" | "about" | "support" | "process" };

/**
 * Thanh mục trong trang danh sách (site gốc có Sản phẩm / Giới thiệu / Hỗ trợ mua xe / Quy trình mua xe).
 * Dính ngay dưới header; mục ứng với section đang xem được tô (ui-ux: nav-state-active).
 * Link neo thường (#id) nên chạy cả khi JS chưa tải; scroll-margin ở section tránh bị header che.
 */
export function ListingNav({ items }: { items: ListingNavItem[] }) {
  const t = useTranslations("Listing.nav");
  const ids = useMemo(() => items.map((i) => i.id), [items]);
  const active = useScrollSpy(ids);

  return (
    <nav
      aria-label={t("label")}
      className="sticky top-header z-30 border-b border-line bg-white/95 backdrop-blur-sm"
    >
      <ul className="mx-auto flex max-w-[1600px] [scrollbar-width:none] gap-2 overflow-x-auto px-4 md:justify-center md:gap-8 md:px-8">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              aria-current={active === i.id ? "location" : undefined}
              className={cn(
                "relative inline-flex min-h-12 items-center px-2 text-sm whitespace-nowrap text-body transition-colors hover:text-brand",
                "after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:scale-x-0 after:bg-brand after:transition-transform aria-[current=location]:text-brand aria-[current=location]:after:scale-x-100",
              )}
            >
              {t(i.key)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
