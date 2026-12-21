"use client";

import { useEffect, useMemo, useRef } from "react";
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
  const scroller = useRef<HTMLDivElement>(null);

  // Thanh dài hơn màn hình: cuộn ngang để mục đang xem nằm giữa (chỉ đổi scrollLeft, không cuộn trang)
  useEffect(() => {
    const box = scroller.current;
    const link = box?.querySelector<HTMLElement>(`a[href="#${CSS.escape(active)}"]`);
    if (!box || !link || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({
      left: link.offsetLeft - box.clientWidth / 2 + link.offsetWidth / 2,
      behavior: "smooth",
    });
  }, [active]);

  return (
    <nav
      aria-label={label}
      className="sticky top-header z-30 border-b border-line bg-white/95 backdrop-blur-sm"
    >
      {/* w-max + mx-auto: vừa màn hình thì căn giữa, dài hơn thì bắt đầu từ mép trái và cuộn ngang (không bị cắt mục đầu) */}
      <div ref={scroller} className="[scrollbar-width:none] overflow-x-auto">
        <ul className="mx-auto flex w-max gap-2 px-4 md:gap-8 md:px-8">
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
      </div>
    </nav>
  );
}
