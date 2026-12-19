"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useScrollSpy } from "@/hooks/use-scroll-spy";
import { Link } from "@/i18n/navigation";
import type { ContentMeta, TocItem } from "@/lib/content";
import { cn } from "@/lib/utils";

/**
 * Mục lục trang nội dung. Desktop: cột trái dính, tô mục đang xem như site gốc.
 * Mobile: khối thu gọn "Mục lục" phía trên bài.
 */
export function ContentToc({
  items,
  actions,
}: {
  items: TocItem[];
  actions?: ContentMeta["actions"];
}) {
  const t = useTranslations("Content");
  const ids = useMemo(() => items.map((i) => i.id), [items]);
  const active = useScrollSpy(ids);

  const links = (onDesktop: boolean) => (
    <ul className="flex flex-col">
      {items.map((i) => (
        <li key={i.id}>
          <a
            href={`#${i.id}`}
            aria-current={onDesktop && active === i.id ? "location" : undefined}
            className="block border-b border-transparent py-3 text-[0.9375rem] text-body transition-colors hover:text-brand aria-[current=location]:border-brand aria-[current=location]:font-medium aria-[current=location]:text-brand"
          >
            {i.title}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <details className="group mb-8 rounded-sm border border-line px-4 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-semibold text-ink [&::-webkit-details-marker]:hidden">
          {t("toc")}
          <ChevronDown
            aria-hidden
            className="size-5 text-muted transition-transform group-open:rotate-180"
          />
        </summary>
        {links(false)}
      </details>

      <nav aria-label={t("toc")} className="hidden lg:block">
        <div className="sticky top-[calc(var(--spacing-header)+2rem)] flex flex-col gap-6">
          {links(true)}
          {actions?.length ? (
            <div className="flex flex-col gap-3">
              {actions.map((a) => (
                <Link
                  key={a.href}
                  href={a.href}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "md", block: true }),
                    "text-xs tracking-wider uppercase",
                  )}
                >
                  {a.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </nav>
    </>
  );
}
