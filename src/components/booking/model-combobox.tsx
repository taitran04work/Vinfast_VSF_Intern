"use client";

import { useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type TestDriveModel = {
  slug: string;
  name: string;
  type: "car" | "scooter";
  /** Ảnh thay cho 3D khi xe chưa có model */
  image: string | null;
};

/** Bỏ dấu, khoảng trắng, ký tự lạ: gõ "vf8", "VF-8" hay "the he moi" đều ra kết quả */
const compact = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Ô chọn xe gõ để tìm (ARIA combobox): mũi tên để di chuyển, Enter chọn, Esc đóng. */
export function ModelCombobox({
  id,
  models,
  value,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  models: TestDriveModel[];
  value: string;
  onChange: (slug: string) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const t = useTranslations("Booking.testDrive");
  const tt = useTranslations("Tools");
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  /** null: chưa gõ gì từ lúc mở, ô hiện tên xe đang chọn và danh sách đủ mọi xe */
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(-1);

  const selected = models.find((m) => m.slug === value);
  const q = compact(query ?? "");
  // Chưa gõ: chỉ liệt kê loại xe đang chọn. Đang gõ: tìm trong cả ô tô và xe máy điện.
  const types = q || !selected ? (["car", "scooter"] as const) : [selected.type];
  const groups = types
    .map((type) => ({
      type,
      items: models.filter((m) => m.type === type && compact(m.name).includes(q)),
    }))
    .filter((g) => g.items.length > 0);
  const flat = groups.flatMap((g) => g.items);
  const optionId = (slug: string) => `${listId}-${slug}`;

  function move(i: number) {
    setActive(i);
    const slug = flat[i]?.slug;
    if (slug) {
      listRef.current
        ?.querySelector(`#${CSS.escape(optionId(slug))}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  }
  function show() {
    if (open) return;
    setOpen(true);
    setQuery(null);
    setActive(-1);
  }
  function close() {
    setOpen(false);
    setQuery(null);
    setActive(-1);
  }
  function pick(slug: string) {
    onChange(slug);
    close();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      if (!flat.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      move(
        active < 0 ? (step > 0 ? 0 : flat.length - 1) : (active + step + flat.length) % flat.length,
      );
    } else if (e.key === "Enter" && open) {
      e.preventDefault(); // đang chọn xe: Enter không gửi form
      const m = flat[active];
      if (m) pick(m.slug);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close();
    }
  }

  return (
    <div className="relative">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted"
      />
      <Input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && flat[active] ? optionId(flat[active].slug) : undefined}
        aria-required
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        spellCheck={false}
        placeholder={t("searchPlaceholder")}
        className="pl-12 text-base"
        value={query ?? selected?.name ?? ""}
        onFocus={(e) => {
          e.currentTarget.select();
          show();
        }}
        onClick={show}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
          // Đang gõ thì tô sẵn kết quả đầu để Enter chọn ngay
          setActive(e.target.value.trim() ? 0 : -1);
        }}
        onBlur={close}
        onKeyDown={onKeyDown}
      />
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={t("chooseModel")}
        data-lenis-prevent
        hidden={!open}
        // Giữ focus ở ô nhập khi bấm hoặc kéo thanh cuộn trong danh sách
        onMouseDown={(e) => e.preventDefault()}
        className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-sm border border-line bg-white py-1 shadow-lg"
      >
        {groups.map((g) => (
          <div key={g.type} role="group" aria-label={tt(g.type === "car" ? "cars" : "scooters")}>
            <p aria-hidden className="px-4 pt-3 pb-1 text-xs font-medium text-muted">
              {tt(g.type === "car" ? "cars" : "scooters")}
            </p>
            {g.items.map((m) => {
              const i = flat.indexOf(m);
              return (
                <div
                  key={m.slug}
                  id={optionId(m.slug)}
                  role="option"
                  aria-selected={m.slug === value}
                  onClick={() => pick(m.slug)}
                  onMouseMove={() => active !== i && setActive(i)}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 text-sm text-ink",
                    i === active && "bg-brand-50",
                    m.slug === value && "font-semibold",
                  )}
                >
                  {m.name}
                  {m.slug === value && <Check aria-hidden className="size-4 text-brand" />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p
        role="status"
        className={cn(
          open && !flat.length
            ? "absolute inset-x-0 top-full z-30 mt-1 rounded-sm border border-line bg-white p-4 text-sm text-body shadow-lg"
            : "sr-only",
        )}
      >
        {open && !flat.length ? t("noModel") : ""}
      </p>
    </div>
  );
}
