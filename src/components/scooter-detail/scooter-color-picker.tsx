"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { VehicleViewer } from "@/components/three/vehicle-viewer";
import { buttonVariants } from "@/components/ui/button";
import { vehicles3D } from "@/data/vehicles-3d";
import type { CatalogColor } from "@/lib/catalog/types";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

const TEXT = {
  hint: {
    vi: "Ảnh minh hoạ. Màu thực tế xem tại showroom.",
    en: "Illustrative image. See actual colours at a showroom.",
  },
  colors: { vi: "màu", en: "colours" },
} as const;

/**
 * Chọn màu xe máy điện: xe có model 3D thì đổi màu ngay trên model, xe khác dùng ảnh cố định. Ô màu đổi tên màu đang chọn và
 * truyền màu sang trang đặt cọc (?exterior=). Radio thật nên dùng được bằng bàn phím.
 */
export function ScooterColorPicker({
  slug,
  name,
  image,
  price,
  colors,
}: {
  slug: string;
  name: string;
  image: string;
  price: number;
  colors: CatalogColor[];
}) {
  const t = useTranslations("CarDetail");
  const tc = useTranslations("Common");
  const locale = useLocale() as AppLocale;
  const [selected, setSelected] = useState(colors[0]?.slug ?? "");
  const color = colors.find((c) => c.slug === selected) ?? colors[0];
  const model3D = vehicles3D[slug];
  const total = price + (color?.surcharge ?? 0);

  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
      {model3D ? (
        <VehicleViewer
          vehicle={model3D}
          colorId={color?.slug ?? ""}
          className="aspect-[4/3] rounded-lg"
          sizes="(min-width: 1024px) 55vw, 100vw"
        />
      ) : (
        <div className="relative">
          <div
            aria-hidden
            className="absolute inset-x-[10%] bottom-[6%] h-[12%] rounded-[50%] bg-black/10 blur-2xl"
          />
          <div className="relative aspect-[4/3] w-full">
            {image && (
              <Image
                src={image}
                alt={t("imageAlt", { name })}
                fill
                sizes="(min-width: 1024px) 55vw, 100vw"
                className="object-contain"
              />
            )}
          </div>
        </div>
      )}

      <div>
        <fieldset>
          <legend className="text-sm text-muted">
            {t("exteriorColor")} · {colors.length} {TEXT.colors[locale]}
          </legend>
          <p className="mt-2 text-2xl font-semibold text-ink" aria-live="polite">
            {color?.name}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {colors.map((c) => (
              <label key={c.slug} className="cursor-pointer" title={c.name}>
                <input
                  type="radio"
                  name="scooter-color"
                  value={c.slug}
                  checked={c.slug === selected}
                  onChange={() => setSelected(c.slug)}
                  className="peer sr-only"
                />
                <span className="sr-only">{c.name}</span>
                <span
                  aria-hidden
                  className={cn(
                    "block size-11 rounded-full border border-black/10 ring-offset-2 transition-shadow",
                    "peer-checked:ring-2 peer-checked:ring-brand peer-focus-visible:ring-2 peer-focus-visible:ring-ink",
                  )}
                  style={{ background: c.hex }}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-8 border-t border-line pt-6">
          <p className="text-sm text-muted">{tc("listedPrice")}</p>
          <p className="mt-1 text-3xl font-semibold text-ink">{formatVnd(total, locale)}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={{
                pathname: "/dat-coc/xe-may-dien",
                query: { model: slug, ...(color ? { exterior: color.slug } : {}) },
              }}
              className={buttonVariants()}
            >
              {tc("deposit")}
            </Link>
            <Link
              href={{ pathname: "/lai-thu", query: { model: slug } }}
              className={buttonVariants({ variant: "secondary" })}
            >
              {tc("testDrive")}
            </Link>
          </div>
          <p className="mt-4 text-xs text-subtle">{TEXT.hint[locale]}</p>
        </div>
      </div>
    </div>
  );
}
