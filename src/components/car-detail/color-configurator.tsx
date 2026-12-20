"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Download } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { VehicleViewer } from "@/components/three/vehicle-viewer";
import { buttonVariants } from "@/components/ui/button";
import { RadioCard, RadioGroup } from "@/components/ui/checkbox";
import { SwatchGroup } from "@/components/ui/swatch";
import type { VariantHighlights } from "@/data/car-details";
import { vehicles3D } from "@/data/vehicles-3d";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ConfiguratorProps {
  slug: string;
  name: string;
  title: string;
  variants: { slug: string; name: string; price: number }[];
  colors: { slug: string; name: string; hex: string; surcharge: number }[];
  /** Ảnh xe khi không có model 3D */
  image: string;
  highlights?: Record<string, VariantHighlights>;
  /** Xe chưa có dữ liệu theo phiên bản: dùng quãng đường và số chỗ của catalog */
  fallbackStats: { rangeKm: number | null; rangeStandard: string | null; seats: number };
  warranty?: string;
  brochure?: string;
}

/**
 * Khối "Màu sắc & phiên bản" (SPEC F-12 mục 2): chọn phiên bản và màu, xem giá niêm yết và chỉ số theo
 * phiên bản, nút "Đặt cọc ngay" mang sẵn lựa chọn sang trang đặt cọc. Xe có model thì thay ảnh tĩnh bằng
 * trình xem 3D (F-30): màu sơn đổi theo ô màu, có hotspot và chế độ nội thất (T-12, T-13).
 */
export function ColorConfigurator(props: ConfiguratorProps) {
  const { slug, name, variants, colors, highlights, fallbackStats } = props;
  const t = useTranslations("CarDetail");
  const tc = useTranslations("Common");
  const locale = useLocale() as AppLocale;
  const [variant, setVariant] = useState(variants[0]?.slug ?? "");
  const [colorSlug, setColorSlug] = useState(colors[0]?.slug ?? "");

  const model3D = vehicles3D[slug];
  const selectedVariant = variants.find((v) => v.slug === variant) ?? variants[0];
  const color = colors.find((c) => c.slug === colorSlug) ?? colors[0];
  const price = (selectedVariant?.price ?? 0) + (color?.surcharge ?? 0);
  const hl = highlights?.[variant];

  // Ô màu: ưu tiên ô màu của model 3D (có gradient cho màu hai tông), không có thì mã màu catalog
  const swatches = colors.map((c) => ({
    value: c.slug,
    name: c.name,
    color: model3D?.colors.find((m) => m.id === c.slug)?.swatch ?? c.hex,
  }));

  const stats = hl
    ? [
        {
          value: String(hl.rangeKm),
          unit: t("stats.rangeUnit", { standard: hl.rangeStandard }),
          label: t("stats.range"),
        },
        {
          value: String(hl.fastChargeMinutes),
          unit: t("stats.minutes"),
          label: t("stats.fastCharge"),
        },
        ...(props.warranty
          ? [{ value: props.warranty, unit: t("stats.warrantyNote"), label: t("stats.warranty") }]
          : []),
      ]
    : [
        ...(fallbackStats.rangeKm
          ? [
              {
                value: String(fallbackStats.rangeKm),
                unit: t("stats.rangeUnit", { standard: fallbackStats.rangeStandard ?? "" }),
                label: t("stats.range"),
              },
            ]
          : []),
        { value: String(fallbackStats.seats), unit: "", label: t("stats.seats") },
      ];

  const depositHref = {
    pathname: "/dat-coc/o-to",
    query: { model: slug, variant, ...(color ? { exterior: color.slug } : {}) },
  } as const;

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-7 xl:col-span-8">
        {model3D ? (
          <VehicleViewer
            key={slug}
            vehicle={model3D}
            colorId={colorSlug}
            className="aspect-[4/3] sm:aspect-[16/10]"
            sizes="(min-width: 1024px) 60vw, 100vw"
          />
        ) : (
          <div className="relative aspect-[16/10] rounded-sm bg-gradient-to-b from-white to-surface">
            <Image
              src={props.image}
              alt={t("imageAlt", { name })}
              fill
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="object-contain p-[6%]"
            />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-6 lg:col-span-5 xl:col-span-4">
        <h2 className="heading-section">{props.title}</h2>

        {variants.length > 1 && (
          <fieldset>
            <legend className="mb-3 text-sm font-medium text-ink">{t("variant")}</legend>
            <RadioGroup value={variant} onValueChange={setVariant} className="grid gap-2">
              {variants.map((v) => (
                <RadioCard key={v.slug} value={v.slug}>
                  <span className="block font-medium text-ink">
                    {name} {v.name}
                  </span>
                  <span className="block text-sm text-muted">
                    {t("variantPrice", { price: formatVnd(v.price, locale) })}
                  </span>
                </RadioCard>
              ))}
            </RadioGroup>
          </fieldset>
        )}

        {colors.length > 0 && (
          <div>
            <p className="mb-3 text-sm font-medium text-ink">
              {t("exteriorColor")}: <span className="font-normal text-body">{color?.name}</span>
            </p>
            <SwatchGroup
              options={swatches}
              value={colorSlug}
              onValueChange={setColorSlug}
              shape="round"
              label={t("exteriorColor")}
            />
          </div>
        )}

        <dl className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-line py-5">
          <div className="col-span-2">
            <dt className="text-sm text-muted">{tc("listedPrice")}</dt>
            <dd className="mt-1 text-2xl font-semibold text-ink" aria-live="polite">
              {formatVnd(price, locale)}
            </dd>
          </div>
          {stats.map((s) => (
            <div key={s.label} className={cn(stats.length % 2 === 1 && "last:col-span-2")}>
              <dt className="text-sm text-muted">{s.label}</dt>
              <dd className="mt-1 text-ink">
                <span className="text-xl font-semibold">{s.value}</span>{" "}
                <span className="text-sm text-body">{s.unit}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={depositHref} className={buttonVariants()}>
            {tc("deposit")}
          </Link>
          {props.brochure && (
            <a
              href={props.brochure}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "link" }), "gap-1.5")}
            >
              <Download aria-hidden />
              {tc("downloadBrochure")}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
