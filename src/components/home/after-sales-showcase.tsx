"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { afterSalesCards, afterSalesLinks } from "@/data/home";
import { cn } from "@/lib/utils";

/**
 * "Đồng hành dài lâu" (SPEC F-10 mục 4). Desktop: 3 thẻ ảnh, thẻ đang chọn giãn rộng và hiện mô tả
 * (giống site gốc). Chọn bằng rê chuột, focus bàn phím hoặc chạm (ui-ux: không chỉ dựa vào hover).
 * Mobile: thẻ xếp dọc, luôn hiện mô tả.
 */
export function AfterSalesShowcase() {
  const t = useTranslations("Home.afterSales");
  const [active, setActive] = useState(1);

  return (
    <section aria-labelledby="after-sales-title" className="py-14 md:py-20">
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        <div className="mx-auto max-w-[1100px] text-center">
          <h2 id="after-sales-title" className="heading-section">
            {t("title")}
          </h2>
          <p className="mt-4 text-base text-muted md:text-lg">{t("body")}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {afterSalesLinks.map((l) => (
              <Link
                key={l.key}
                href={l.href}
                className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-brand-50 hover:text-brand"
              >
                <Image src={l.icon} alt="" width={20} height={20} unoptimized />
                {t(`links.${l.key}`)}
              </Link>
            ))}
          </div>
        </div>

        <ul className="mt-10 flex flex-col gap-4 md:h-[560px] md:flex-row">
          {afterSalesCards.map((c, i) => {
            const isActive = i === active;
            return (
              <li
                key={c.key}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "relative h-80 overflow-hidden rounded-lg transition-[flex-grow] duration-500 ease-(--ease-out-soft) md:h-auto md:min-w-0",
                  isActive ? "md:grow-[2.1]" : "md:grow",
                )}
                style={{ flexBasis: 0 }}
              >
                <Image
                  src={c.image}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
                <div
                  className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent"
                  aria-hidden
                />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end p-6 text-center text-white">
                  <h3 className="text-2xl font-normal text-white md:text-[1.75rem]">
                    {t(`cards.${c.key}.title`)}
                  </h3>
                  <p
                    className={cn(
                      "mt-1 text-base transition-opacity duration-300",
                      isActive ? "md:opacity-100" : "md:opacity-0",
                    )}
                  >
                    {t(`cards.${c.key}.body`)}
                  </p>
                </div>
                {/* Nút phủ cả thẻ để mở rộng bằng bàn phím/chạm (chỉ có tác dụng trên desktop) */}
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  aria-pressed={isActive}
                  aria-label={t(`cards.${c.key}.title`)}
                  className="absolute inset-0 hidden rounded-lg md:block"
                />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
