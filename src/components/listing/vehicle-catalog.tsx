"use client";

import { useDeferredValue, useId, useMemo, useState } from "react";
import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";
import type { CatalogItem } from "@/data/listing";
import type { AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { LEAD_FORM_ID, LEAD_MODEL_EVENT } from "./lead-form";

type Kind = "cars" | "scooters";
const PAGE_SIZE = 8;

/** Bỏ dấu tiếng Việt để tìm "vf 8 the he moi" vẫn ra "VF 8 Thế hệ mới" */
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

function CatalogCard({ item, kind }: { item: CatalogItem; kind: Kind }) {
  const t = useTranslations("Listing.catalog");
  const format = useFormatter();
  const locale = useLocale() as AppLocale;
  const detailHref = `/${kind === "cars" ? "o-to" : "xe-may-dien"}/${item.slug}`;
  const depositHref = `/dat-coc/${kind === "cars" ? "o-to" : "xe-may-dien"}?model=${item.slug}`;

  return (
    <li className="group flex flex-col overflow-hidden rounded-lg bg-surface transition-shadow hover:shadow-md">
      <Link href={detailHref} className="flex flex-1 flex-col items-center px-4 pt-6 text-center">
        <div className="relative aspect-[16/9] w-full">
          <Image
            src={item.image}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-contain transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
          />
          {item.isNew && (
            <Badge tone="brand" className="absolute top-0 left-0">
              {t("isNew")}
            </Badge>
          )}
        </div>
        <h3 className="mt-4 text-xl font-medium text-ink">{item.name}</h3>
        {item.description && <p className="mt-1 text-sm text-muted">{item.description[locale]}</p>}
        <p className="mt-1 text-sm text-body">
          {t("priceFrom", { price: format.number(item.price, "currency") })}
        </p>
      </Link>
      <div className="flex flex-col gap-2 p-4 pt-4">
        <a
          href={`#${LEAD_FORM_ID}`}
          onClick={() =>
            window.dispatchEvent(new CustomEvent(LEAD_MODEL_EVENT, { detail: item.slug }))
          }
          className={cn(buttonVariants({ variant: "ghost", block: true }), "h-11")}
        >
          {t("quote")}
          <span className="sr-only"> {item.name}</span>
        </a>
        <Link href={depositHref} className={cn(buttonVariants({ block: true }), "h-11")}>
          {t("deposit")}
          <span className="sr-only"> {item.name}</span>
        </Link>
      </div>
    </li>
  );
}

/**
 * Lưới xe có lọc theo nhóm, tìm theo tên (không cần gõ dấu) và sắp xếp theo giá (SPEC F-11).
 * Rà theo ui-ux-pro-max: nút lọc có aria-pressed, số kết quả đọc qua aria-live,
 * trạng thái rỗng có hướng dẫn, "Xem thêm" thay cho phân trang để giữ vị trí cuộn.
 */
export function VehicleCatalog({
  items,
  groups,
  kind,
  showAll = false,
}: {
  items: CatalogItem[];
  /** key nhóm, nhãn lấy từ Nav.tabs */
  groups: string[];
  kind: Kind;
  /** Có nút "Tất cả" (trang xe máy) hay không (trang ô tô chỉ có 2 nhóm) */
  showAll?: boolean;
}) {
  const t = useTranslations();
  const id = useId();
  const [group, setGroup] = useState(showAll ? "all" : groups[0]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"asc" | "desc">("asc");
  const [expanded, setExpanded] = useState(false);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = normalize(deferredQuery);
    return items
      .filter((i) => group === "all" || i.group === group)
      .filter((i) => !q || normalize(i.name).includes(q))
      .toSorted((a, b) => (sort === "asc" ? a.price - b.price : b.price - a.price));
  }, [items, group, deferredQuery, sort]);

  const visible = expanded ? filtered : filtered.slice(0, PAGE_SIZE);
  const chips = showAll ? ["all", ...groups] : groups;

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label={t("Listing.catalog.filterLabel")}
          className="flex w-fit flex-wrap gap-1 rounded-md bg-surface p-1.5"
        >
          {chips.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={group === g}
              onClick={() => {
                setGroup(g);
                setExpanded(false);
              }}
              className="min-h-10 rounded-sm px-5 text-sm text-body transition-colors hover:text-ink aria-pressed:bg-white aria-pressed:text-brand aria-pressed:shadow-xs md:px-8"
            >
              {g === "all" ? t("Listing.catalog.all") : t(`Nav.tabs.${g}` as "Nav.tabs.personal")}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative">
            <label htmlFor={`${id}-q`} className="sr-only">
              {t("Listing.catalog.search")}
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              id={`${id}-q`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Listing.catalog.search")}
              className="h-11 w-full rounded-sm border border-line bg-white pr-10 pl-9 text-sm text-ink placeholder:text-subtle focus:border-brand focus:outline-none sm:w-64 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t("Listing.catalog.clearSearch")}
                className="absolute top-1/2 right-1 inline-flex size-9 -translate-y-1/2 items-center justify-center text-muted hover:text-ink"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>
          <label htmlFor={`${id}-sort`} className="sr-only">
            {t("Listing.catalog.sortLabel")}
          </label>
          <NativeSelect
            id={`${id}-sort`}
            value={sort}
            onChange={(e) => setSort(e.target.value as "asc" | "desc")}
            className="h-11 sm:w-56"
          >
            <option value="asc">{t("Listing.catalog.sortAsc")}</option>
            <option value="desc">{t("Listing.catalog.sortDesc")}</option>
          </NativeSelect>
        </div>
      </div>

      <p aria-live="polite" className="mt-4 text-sm text-muted">
        {t("Listing.catalog.resultCount", { count: filtered.length })}
      </p>

      {filtered.length === 0 ? (
        <p className="mt-6 rounded-lg bg-surface p-10 text-center text-body">
          {t("Listing.catalog.empty")}
        </p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {visible.map((item) => (
            <CatalogCard key={item.slug} item={item} kind={kind} />
          ))}
        </ul>
      )}

      {filtered.length > PAGE_SIZE && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className={buttonVariants({ variant: "outline" })}
          >
            {expanded ? t("Listing.catalog.showLess") : t("Listing.catalog.showMore")}
          </button>
        </div>
      )}
    </div>
  );
}
