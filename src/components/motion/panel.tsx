"use client";

import { useRef, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { usePanelView } from "./use-panel-view";

/**
 * Khung một panel toàn màn hình của trang chủ: gắn data-panel cho bộ cuộn theo panel (panel-pager.tsx)
 * và data-inview để các phần tử .reveal-item bên trong hiện dần mỗi lần panel vào màn hình.
 * Nội dung bên trong có thể là Server Component.
 */
export function Panel({
  name,
  theme = "light",
  className,
  children,
  ...props
}: ComponentProps<"section"> & { name: string; theme?: "light" | "dark" }) {
  const ref = useRef<HTMLElement>(null);
  const { inView } = usePanelView(ref);
  return (
    <section
      ref={ref}
      data-panel={name}
      data-panel-theme={theme}
      data-motion-skip
      data-inview={inView === null ? undefined : String(inView)}
      className={cn("relative flex min-h-panel flex-col overflow-hidden", className)}
      {...props}
    >
      {children}
    </section>
  );
}
