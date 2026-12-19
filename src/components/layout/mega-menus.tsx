"use client";

import { NavigationMenu, Tabs as TabsPrimitive } from "radix-ui";
import { useFormatter, useTranslations } from "next-intl";
import { BookOpen, Bus, CalendarCheck, Car, ChevronRight, MapPin, Bike } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import {
  afterSalesCards,
  afterSalesGroups,
  carBuyOnline,
  carTabs,
  carTools,
  chargingCard,
  chargingGroups,
  scooterBuyOnline,
  scooterTabs,
  scooterTools,
  type NavLink,
} from "@/config/navigation";
import { cn } from "@/lib/utils";
import { toolIcons } from "./nav-icons";
import { Chip, VehicleThumb } from "./vehicle-card";

/** Link trong mega menu: bấm vào thì Radix tự đóng menu. */
function MenuLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <NavigationMenu.Link asChild>
      <Link href={href} className={className}>
        {children}
      </Link>
    </NavigationMenu.Link>
  );
}

const sideTab =
  "flex w-full items-center justify-between rounded-xs px-4 py-3 text-left text-base text-body transition-colors hover:bg-surface hover:text-ink data-[state=active]:font-semibold data-[state=active]:text-brand";

/** Cột trái: tab dọc + công cụ + nút mua online (giống mega menu "Ô tô" của site gốc) */
function SideColumn({
  tabs,
  tools,
  buyOnline,
}: {
  tabs: { key: string }[];
  tools: NavLink[];
  buyOnline: NavLink;
}) {
  const t = useTranslations("Nav");
  return (
    <div className="flex w-64 shrink-0 flex-col border-r border-line py-6 pr-6">
      <TabsPrimitive.List aria-orientation="vertical" className="flex flex-col gap-1">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger key={tab.key} value={tab.key} className={cn(sideTab, "group")}>
            {t(`tabs.${tab.key}` as "tabs.personal")}
            <ChevronRight
              className="size-4 opacity-0 transition-opacity group-data-[state=active]:opacity-100"
              aria-hidden
            />
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>

      <div className="mt-6 border-t border-line pt-6">
        <p className="px-4 text-sm font-semibold text-ink">{t("toolsTitle")}</p>
        <ul className="mt-2">
          {tools.map((tool) => {
            const Icon = tool.icon ? toolIcons[tool.icon] : null;
            return (
              <li key={tool.key}>
                <MenuLink
                  href={tool.href}
                  className="flex min-h-10 items-center gap-3 rounded-xs px-4 text-sm text-body transition-colors hover:bg-surface hover:text-brand"
                >
                  {Icon && <Icon className="size-4.5 text-brand" aria-hidden />}
                  {t(`links.${tool.key}` as "links.compare")}
                </MenuLink>
              </li>
            );
          })}
        </ul>
      </div>

      <MenuLink
        href={buyOnline.href}
        className={cn(buttonVariants({ variant: "secondary", block: true }), "mt-6 bg-surface")}
      >
        {t(`links.${buyOnline.key}` as "links.buyCarOnline")}
      </MenuLink>
    </div>
  );
}

const panelBody = "max-h-[calc(100dvh-var(--spacing-header)-2rem)] overflow-y-auto";

export function CarMegaMenu() {
  const t = useTranslations();
  return (
    <TabsPrimitive.Root
      defaultValue={carTabs[0].key}
      orientation="vertical"
      className="container-site flex"
    >
      <SideColumn tabs={carTabs} tools={carTools} buyOnline={carBuyOnline} />
      {carTabs.map((tab) => (
        <TabsPrimitive.Content
          key={tab.key}
          value={tab.key}
          className={cn(panelBody, "flex-1 py-6 pl-6 focus-visible:outline-none")}
        >
          <ul className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3">
            {tab.items.map((car) => (
              <li key={car.href}>
                <MenuLink
                  href={car.href}
                  className="group flex flex-col items-center gap-2 rounded-sm p-2 text-center transition-colors hover:bg-surface-2"
                >
                  <VehicleThumb image={car.image} alt={car.name} kind="car" />
                  <span className="font-semibold text-ink group-hover:text-brand">{car.name}</span>
                  <span className="flex flex-wrap justify-center gap-1.5">
                    <Chip>{t("Nav.seats", { count: car.seats })}</Chip>
                    <Chip>{t(`Segments.${car.segment}`)}</Chip>
                  </span>
                </MenuLink>
              </li>
            ))}
          </ul>
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}

export function ScooterMegaMenu() {
  const t = useTranslations("Nav");
  const format = useFormatter();
  return (
    <TabsPrimitive.Root
      defaultValue={scooterTabs[0].key}
      orientation="vertical"
      className="container-site flex"
    >
      <SideColumn tabs={scooterTabs} tools={scooterTools} buyOnline={scooterBuyOnline} />
      {scooterTabs.map((tab) => (
        <TabsPrimitive.Content
          key={tab.key}
          value={tab.key}
          className={cn(panelBody, "flex-1 py-6 pl-6 focus-visible:outline-none")}
        >
          <ul className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            {tab.items.map((s) => (
              <li key={s.href}>
                <MenuLink
                  href={s.href}
                  className="group flex flex-col items-center gap-1.5 rounded-sm p-2 text-center transition-colors hover:bg-surface-2"
                >
                  <VehicleThumb image={s.image} alt={s.name} kind="scooter" />
                  <span className="font-semibold text-ink group-hover:text-brand">{s.name}</span>
                  <span className="text-sm text-muted">
                    {t("priceFrom", { price: format.number(s.priceFrom, "currency") })}
                  </span>
                </MenuLink>
              </li>
            ))}
          </ul>
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}

const groupIcon = { car: Car, scooter: Bike, bus: Bus } as const;
const cardIcon = { bookService: CalendarCheck, findWorkshop: MapPin, manuals: BookOpen } as const;

/** Thẻ lớn bên phải (site gốc dùng ảnh nền; tạm dùng nền màu thương hiệu tới T-11) */
function FeatureCard({ link, icon: Icon }: { link: NavLink; icon: typeof MapPin }) {
  const t = useTranslations("Nav");
  return (
    <MenuLink
      href={link.href}
      className="group relative flex aspect-[4/3] w-48 flex-col justify-end overflow-hidden rounded-sm bg-navy p-4 text-white"
    >
      <Icon
        className="absolute top-4 left-4 size-7 text-white/70 transition-transform duration-300 group-hover:scale-110"
        aria-hidden
      />
      <span className="text-sm font-bold tracking-wide uppercase">
        {t(`links.${link.key}` as "links.bookService")}
      </span>
    </MenuLink>
  );
}

/** Hậu mãi: tab Ô tô / Xe máy điện / Xe bus + danh sách link + 3 thẻ */
export function AfterSalesMegaMenu() {
  const t = useTranslations("Nav");
  return (
    <TabsPrimitive.Root
      defaultValue={afterSalesGroups[0].key}
      orientation="vertical"
      className="container-site flex gap-8 py-6"
    >
      <TabsPrimitive.List aria-orientation="vertical" className="flex w-48 shrink-0 flex-col gap-1">
        {afterSalesGroups.map((g) => {
          const Icon = groupIcon[g.key as keyof typeof groupIcon];
          return (
            <TabsPrimitive.Trigger
              key={g.key}
              value={g.key}
              className={cn(sideTab, "justify-start gap-3")}
            >
              <Icon className="size-5" aria-hidden />
              {t(`tabs.${g.key}` as "tabs.car")}
            </TabsPrimitive.Trigger>
          );
        })}
      </TabsPrimitive.List>
      {afterSalesGroups.map((g) => (
        <TabsPrimitive.Content
          key={g.key}
          value={g.key}
          className="w-56 shrink-0 focus-visible:outline-none"
        >
          <ul className="flex flex-col">
            {g.items.map((l) => (
              <li key={l.href}>
                <MenuLink
                  href={l.href}
                  className="flex min-h-10 items-center text-sm text-body transition-colors hover:text-brand"
                >
                  {t(`links.${l.key}` as "links.warranty")}
                </MenuLink>
              </li>
            ))}
          </ul>
        </TabsPrimitive.Content>
      ))}
      <div className="ml-auto flex gap-4">
        {afterSalesCards.map((c) => (
          <FeatureCard key={c.key} link={c} icon={cardIcon[c.key as keyof typeof cardIcon]} />
        ))}
      </div>
    </TabsPrimitive.Root>
  );
}

/** Pin & trạm sạc: 2 cột Ô tô / Xe máy điện + thẻ tìm trạm sạc */
export function ChargingMegaMenu() {
  const t = useTranslations("Nav");
  return (
    <div className="container-site flex gap-12 py-6">
      {chargingGroups.map((g) => (
        <div key={g.key} className="w-56">
          <p className="mb-2 text-sm font-semibold text-ink">{t(`tabs.${g.key}` as "tabs.car")}</p>
          <ul>
            {g.items.map((l) => (
              <li key={l.href}>
                <MenuLink
                  href={l.href}
                  className="flex min-h-10 items-center text-sm text-body transition-colors hover:text-brand"
                >
                  {t(`links.${l.key}` as "links.chargingStations")}
                </MenuLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="ml-auto">
        <FeatureCard link={chargingCard} icon={MapPin} />
      </div>
    </div>
  );
}
