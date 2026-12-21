"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Thanh CTA dính đáy màn hình (SPEC F-12 mục 6): hiện khi hero đã cuộn qua, ẩn khi tới form đăng ký
 * tư vấn ở cuối trang (đã có nút gửi, khỏi che). Ẩn khỏi trình đọc màn hình khi không hiện.
 */
export function StickyCta({
  slug,
  name,
  price,
  heroId,
  endId,
  depositPath = "/dat-coc/o-to",
}: {
  slug: string;
  name: string;
  /** Chuỗi giá đã định dạng, vd. "Giá từ 285 triệu đồng" */
  price: string;
  heroId: string;
  endId: string;
  /** Trang đặt cọc: ô tô (mặc định) hoặc xe máy điện */
  depositPath?: "/dat-coc/o-to" | "/dat-coc/xe-may-dien";
}) {
  const tc = useTranslations("Common");
  const [pastHero, setPastHero] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const hero = document.getElementById(heroId);
    const end = document.getElementById(endId);
    const heroObs = new IntersectionObserver(([e]) => setPastHero(!e!.isIntersecting));
    const endObs = new IntersectionObserver(([e]) => setAtEnd(e!.isIntersecting));
    if (hero) heroObs.observe(hero);
    if (end) endObs.observe(end);
    return () => {
      heroObs.disconnect();
      endObs.disconnect();
    };
  }, [heroId, endId]);

  const visible = pastHero && !atEnd;

  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur-sm transition-transform duration-300 motion-reduce:transition-none",
        visible ? "translate-y-0" : "translate-y-full",
      )}
    >
      <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-3 md:px-8">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">{name}</p>
          <p className="truncate text-sm text-muted">{price}</p>
        </div>
        <Link
          href={{ pathname: "/lai-thu", query: { model: slug } }}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "hidden sm:inline-flex",
          )}
        >
          {tc("testDrive")}
        </Link>
        <Link
          href={{ pathname: depositPath, query: { model: slug } }}
          className={buttonVariants({ size: "sm" })}
        >
          {tc("deposit")}
        </Link>
      </div>
    </div>
  );
}
