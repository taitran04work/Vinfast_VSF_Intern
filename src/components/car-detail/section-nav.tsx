"use client";

import { useMemo } from "react";
import { useScrollSpy } from "@/hooks/use-scroll-spy";
import { cn } from "@/lib/utils";

/**
 * Thanh tab dính của trang xe (SPEC F-12): Giới thiệu · Màu sắc · Diện mạo · Ngoại thất · Nội thất ·
 * Thông số kỹ thuật. Dính dưới header, tô mục ứng với section đang xem. Link neo thường (#id) nên vẫn
 * chạy khi JS chưa tải; section có scroll-margin để tiêu đề không bị thanh này che.
 */
export function SectionNav({
  label,
  items,
}: {
  label: string;
  items: { id: string; label: string }[];
}) {
  const ids = useMemo(() => items.map((i) => i.id), [items]);
  const active = useScrollSpy(ids);

  return (
    <nav
      aria-label={label}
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
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
