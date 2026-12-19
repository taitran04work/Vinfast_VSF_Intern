"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Tabs } from "radix-ui";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import type { ShowcaseGroup, ShowcaseVehicle, Spec } from "@/data/home";
import type { AppLocale } from "@/i18n/routing";
import { shortPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

type Kind = "cars" | "scooters";

function SpecItem({ spec }: { spec: Spec }) {
  const t = useTranslations("Home");
  const format = useFormatter();
  const value =
    spec.num !== undefined
      ? `${spec.approx ? "~" : ""}${format.number(spec.num)}`
      : spec.textKey
        ? t(`specValues.${spec.textKey}`)
        : spec.text;
  return (
    // dt đứng trước dd trong HTML (đúng chuẩn <dl>), đảo thứ tự hiển thị bằng flex-col-reverse
    <div className="flex flex-col-reverse items-center text-center lg:items-start lg:text-left">
      <dt className="text-sm text-muted">{t(`specs.${spec.label}`)}</dt>
      <dd className="text-ink">
        <span className="text-xl font-light sm:text-2xl md:text-[2rem] md:leading-10">{value}</span>
        {spec.unit && <span className="ml-1 text-base">{t(`units.${spec.unit}`)}</span>}
      </dd>
    </div>
  );
}

function VehiclePanel({ vehicle }: { vehicle: ShowcaseVehicle }) {
  const t = useTranslations();
  const locale = useLocale() as AppLocale;
  const short = shortPrice(vehicle.price, locale);
  const price = t(`Price.${short.unit}`, { value: short.value });

  return (
    <div className="animate-[fade-in_400ms_var(--ease-out-soft)]">
      {/* Chừa 3rem mỗi bên cho nút mũi tên; chỉ ảnh bị thu lại, hàng thông số vẫn dùng hết bề ngang */}
      <div className="px-12 lg:px-0">
        <div className="relative mx-auto aspect-[100/53] w-full max-w-[900px]">
          <Image
            src={vehicle.image}
            alt={vehicle.name}
            fill
            sizes="(max-width: 1024px) 100vw, 1000px"
            className="object-contain"
          />
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-6 lg:flex-row lg:justify-between">
        <dl className="grid w-full grid-cols-3 gap-2 sm:gap-4 lg:flex lg:w-auto lg:gap-14">
          {vehicle.specs.map((s) => (
            <SpecItem key={s.label} spec={s} />
          ))}
        </dl>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <p className="inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-brand-50 px-4 text-brand">
            <span className="size-3.5 rounded-full bg-brand" aria-hidden />
            {t("Home.showcase.listedPrice", { price })}
          </p>
          <Link href={vehicle.href} className={cn(buttonVariants(), "px-8")}>
            {t("Common.viewDetails")}
            <span className="sr-only"> {vehicle.name}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Chọn mẫu xe trong một nhóm: dải tên (tab) + ảnh + thông số. */
function GroupPanel({ group, kind }: { group: ShowcaseGroup; kind: Kind }) {
  const t = useTranslations("Home");
  const [model, setModel] = useState(group.items[0].href);
  const listRef = useRef<HTMLDivElement>(null);
  const index = group.items.findIndex((v) => v.href === model);
  const step = (d: number) =>
    setModel(group.items[(index + d + group.items.length) % group.items.length].href);

  // Đưa tên xe đang chọn vào giữa dải tên (chỉ cuộn ngang trong dải, không cuộn trang)
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>("[data-state=active]");
    if (!list || !active) return;
    // Tính theo toạ độ màn hình: offsetLeft tính theo phần tử cha định vị, không theo dải tên
    const delta =
      active.getBoundingClientRect().left -
      list.getBoundingClientRect().left -
      list.clientWidth / 2 +
      active.clientWidth / 2;
    list.scrollTo({
      left: list.scrollLeft + delta,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [model]);

  const nav =
    // Mũi tên nằm giữa chiều cao ảnh: dưới lg, ảnh rộng (100vw - lề trang - 6rem) với tỉ lệ 100/53
    "absolute top-[calc(min(100vw-8rem,900px)*0.265)] md:top-[calc(min(100vw-10rem,900px)*0.265)] lg:top-[38%] z-10 inline-flex size-12 -translate-y-1/2 items-center justify-center rounded-full text-ink transition-colors hover:bg-white hover:text-brand";

  return (
    <Tabs.Root value={model} onValueChange={setModel} activationMode="automatic">
      <Tabs.List
        ref={listRef}
        aria-label={t(`${kind}.modelLabel`)}
        className="mx-auto flex max-w-[1300px] snap-x [scrollbar-width:none] gap-2 overflow-x-auto [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)] px-[35%] py-2 md:gap-6"
      >
        {group.items.map((v) => (
          <Tabs.Trigger
            key={v.href}
            value={v.href}
            className="min-h-11 shrink-0 snap-center px-3 text-lg whitespace-nowrap text-subtle uppercase transition-colors hover:text-ink data-[state=active]:font-medium data-[state=active]:text-ink md:text-xl"
          >
            {v.name}
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      <div className="relative mt-6">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label={t("showcase.prev")}
          className={cn(nav, "left-0")}
        >
          <ChevronLeft className="size-7" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label={t("showcase.next")}
          className={cn(nav, "right-0")}
        >
          <ChevronRight className="size-7" aria-hidden />
        </button>
        {group.items.map((v) => (
          <Tabs.Content key={v.href} value={v.href}>
            <VehiclePanel vehicle={v} />
          </Tabs.Content>
        ))}
      </div>
    </Tabs.Root>
  );
}

/**
 * Khối trưng bày xe trang chủ (SPEC F-10 mục 2, 3): tab nhóm xe -> dải tên xe -> ảnh lớn,
 * 3 thông số, giá niêm yết và nút "Xem chi tiết". Dùng Radix Tabs nên bàn phím dùng mũi tên
 * trái/phải để đổi xe, có aria-selected và aria-controls sẵn.
 */
export function VehicleShowcase({ groups, kind }: { groups: ShowcaseGroup[]; kind: Kind }) {
  const t = useTranslations();
  const titleId = `${kind}-title`;

  return (
    <section
      aria-labelledby={titleId}
      className="bg-linear-to-b from-surface from-[54%] to-white to-[54%] py-14 md:py-20"
    >
      <h2 id={titleId} className="sr-only">
        {t(`Home.${kind}.title`)}
      </h2>
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        <Tabs.Root defaultValue={groups[0].key}>
          <Tabs.List
            aria-label={t(`Home.${kind}.groupLabel`)}
            className="mx-auto mb-6 flex w-fit gap-1 rounded-md bg-[#ececec] p-1.5"
          >
            {groups.map((g) => (
              <Tabs.Trigger
                key={g.key}
                value={g.key}
                className="min-h-11 rounded-sm px-4 text-[0.9375rem] whitespace-nowrap text-body transition-colors hover:text-ink data-[state=active]:bg-white data-[state=active]:text-brand sm:px-5 sm:text-base md:px-10 md:text-lg"
              >
                {t(`Nav.tabs.${g.key}` as "Nav.tabs.personal")}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {groups.map((g) => (
            <Tabs.Content key={g.key} value={g.key}>
              <GroupPanel group={g} kind={kind} />
            </Tabs.Content>
          ))}
        </Tabs.Root>
      </div>
    </section>
  );
}
