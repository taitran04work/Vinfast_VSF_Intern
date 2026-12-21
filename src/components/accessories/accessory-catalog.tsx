"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import {
  Cable,
  ExternalLink,
  HardHat,
  Package,
  Shield,
  Smartphone,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  ACCESSORIES,
  ACCESSORY_CATEGORIES,
  ACCESSORY_CATEGORY_LABEL,
  ESTORE_URL,
  type Accessory,
  type AccessoryCategory,
  type AccessoryIcon,
  type AccessoryLocale,
} from "@/data/accessories";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

const ICONS: Record<AccessoryIcon, LucideIcon> = {
  helmet: HardHat,
  shield: Shield,
  box: Package,
  cable: Cable,
  sun: Sun,
  phone: Smartphone,
};

function AccessoryCard({ item, locale }: { item: Accessory; locale: AccessoryLocale }) {
  const Icon = item.icon ? ICONS[item.icon] : Package;
  return (
    <li className="group flex flex-col overflow-hidden rounded-lg bg-surface transition-shadow hover:shadow-md">
      <div className="relative grid aspect-square place-items-center overflow-hidden">
        {item.image && !item.imageIsIcon ? (
          <Image
            src={item.image}
            alt=""
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-contain p-6 transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
          />
        ) : (
          <span className="grid size-24 place-items-center rounded-full bg-white text-brand shadow-sm transition-transform duration-500 group-hover:scale-105">
            {item.image ? (
              <Image src={item.image} alt="" width={48} height={48} className="size-12" />
            ) : (
              <Icon className="size-10" strokeWidth={1.5} aria-hidden />
            )}
          </span>
        )}
        {item.isNew && (
          <Badge tone="brand" className="absolute top-3 left-3">
            {locale === "vi" ? "Mới" : "New"}
          </Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col bg-white p-4 sm:p-5">
        <span className="text-xs text-muted">
          {ACCESSORY_CATEGORY_LABEL[item.category][locale]}
        </span>
        <h3 className="mt-1 text-base leading-snug font-medium text-ink sm:text-lg">
          {item.name[locale]}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-body">{item.desc[locale]}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <span className="font-semibold text-ink">{formatVnd(item.price, locale)}</span>
          <a
            href={ESTORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
          >
            {locale === "vi" ? "Mua" : "Buy"}
            <ExternalLink className="size-3.5" aria-hidden />
            <span className="sr-only"> {item.name[locale]}</span>
          </a>
        </div>
      </div>
    </li>
  );
}

/** Lưới phụ kiện có lọc theo nhóm (chạy ở client) */
export function AccessoryCatalog() {
  const locale = useLocale() as AccessoryLocale;
  const [cat, setCat] = useState<AccessoryCategory | "all">("all");
  const items = cat === "all" ? ACCESSORIES : ACCESSORIES.filter((a) => a.category === cat);
  const chips = ["all", ...ACCESSORY_CATEGORIES] as const;

  return (
    <div>
      <div
        role="group"
        aria-label={locale === "vi" ? "Lọc theo nhóm" : "Filter by category"}
        className="-mx-4 overflow-x-auto px-4"
      >
        <div className="flex w-max gap-2">
          {chips.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
              className={cn(
                "inline-flex h-10 items-center rounded-full border px-5 text-sm whitespace-nowrap transition-colors",
                cat === c
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-white text-ink hover:border-brand hover:text-brand",
              )}
            >
              {ACCESSORY_CATEGORY_LABEL[c][locale]}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {locale === "vi" ? `${items.length} sản phẩm` : `${items.length} products`}
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => (
          <AccessoryCard key={item.id} item={item} locale={locale} />
        ))}
      </ul>
    </div>
  );
}

export function EstoreButton({ label, className }: { label: string; className?: string }) {
  return (
    <a
      href={ESTORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant: "primary" }), className)}
    >
      {label}
      <ExternalLink aria-hidden />
    </a>
  );
}
