"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export type ListingNavItem = { id: string; key: "products" | "about" | "support" | "process" };

/**
 * Thanh mục trong trang danh sách (site gốc có Sản phẩm / Giới thiệu / Hỗ trợ mua xe / Quy trình mua xe).
 * Dính ngay dưới header; mục ứng với section đang xem được tô (ui-ux: nav-state-active).
 * Link neo thường (#id) nên chạy cả khi JS chưa tải; scroll-margin ở section tránh bị header che.
 */
export function ListingNav({ items }: { items: ListingNavItem[] }) {
  const t = useTranslations("Listing.nav");
  const [active, setActive] = useState(items[0].id);

  useEffect(() => {
    // Section đang xem = section cuối cùng có mép trên đã qua mốc 35% màn hình. Tính theo vị trí cuộn
    // (không dùng IntersectionObserver) để vẫn đúng khi nhảy thẳng qua nhiều section, vd. tới form báo giá.
    let frame = 0;
    const update = () => {
      frame = 0;
      const mark = window.innerHeight * 0.35;
      let current = items[0].id;
      for (const i of items) {
        const el = document.getElementById(i.id);
        if (el && el.getBoundingClientRect().top <= mark) current = i.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items]);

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
