"use client";

import { Suspense, useState } from "react";
import { NavigationMenu } from "radix-ui";
import { useTranslations } from "next-intl";
import { ChevronDown, Menu, User } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { simpleLinks } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileDrawer } from "./mobile-drawer";
import { AfterSalesMegaMenu, CarMegaMenu, ChargingMegaMenu, ScooterMegaMenu } from "./mega-menus";

type MegaKey = "cars" | "scooters" | "afterSales" | "charging";

/** Mục menu nào "đang ở" theo URL hiện tại (nav-state-active) */
const sectionPrefixes: Record<MegaKey | keyof typeof simpleLinks, string[]> = {
  about: ["/gioi-thieu"],
  cars: ["/o-to", "/so-sanh", "/du-toan/lan-banh", "/du-toan/tra-gop", "/dat-coc/o-to"],
  scooters: ["/xe-may-dien", "/du-toan/xe-may-dien", "/dat-coc/xe-may-dien"],
  accessories: ["/phu-kien"],
  afterSales: ["/hau-mai", "/dat-lich-dich-vu"],
  charging: ["/pin-tram-sac", "/showroom-tram-sac"],
  energy: ["/pin-tram-sac/luu-tru-nang-luong"],
};

const navItem =
  "relative inline-flex h-header items-center gap-1 px-3 text-base font-medium tracking-[-0.02em] text-ink transition-colors hover:text-brand data-[state=open]:text-brand aria-[current=page]:text-brand";

/** Ngăn mở menu khi chỉ rê chuột: site gốc mở mega menu bằng click (ui-ux: hover-vs-tap). */
const clickOnly = {
  onPointerMove: (e: React.PointerEvent) => e.preventDefault(),
  onPointerLeave: (e: React.PointerEvent) => e.preventDefault(),
};

const megaMenus: { key: MegaKey; Panel: () => React.JSX.Element }[] = [
  { key: "cars", Panel: CarMegaMenu },
  { key: "scooters", Panel: ScooterMegaMenu },
  { key: "afterSales", Panel: AfterSalesMegaMenu },
  { key: "charging", Panel: ChargingMegaMenu },
];

type DesktopNavProps = { value: string; onValueChange: (v: string) => void };

/** Menu ngang desktop. `pathname` rỗng = chưa biết trang hiện tại (static shell), không tô mục nào. */
function DesktopNav({ pathname, value, onValueChange }: DesktopNavProps & { pathname: string }) {
  const t = useTranslations("Nav");

  const isActive = (key: keyof typeof sectionPrefixes) =>
    pathname !== "" &&
    sectionPrefixes[key].some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const simple = (key: keyof typeof simpleLinks) => (
    <NavigationMenu.Item key={key}>
      <NavigationMenu.Link asChild active={isActive(key)}>
        <Link
          href={simpleLinks[key]}
          className={navItem}
          aria-current={isActive(key) ? "page" : undefined}
        >
          {t(key)}
        </Link>
      </NavigationMenu.Link>
    </NavigationMenu.Item>
  );

  const mega = ({ key, Panel }: (typeof megaMenus)[number]) => (
    <NavigationMenu.Item key={key} value={key}>
      <NavigationMenu.Trigger className={cn(navItem, isActive(key) && "text-brand")} {...clickOnly}>
        {t(key)}
        <ChevronDown
          className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180 [[data-state=open]>&]:rotate-180"
          aria-hidden
        />
      </NavigationMenu.Trigger>
      <NavigationMenu.Content
        {...clickOnly}
        className="data-[motion^=from-]:animate-[fade-in_200ms_var(--ease-out-soft)]"
      >
        <Panel />
      </NavigationMenu.Content>
    </NavigationMenu.Item>
  );

  return (
    <NavigationMenu.Root
      value={value}
      onValueChange={onValueChange}
      aria-label={t("mainNav")}
      className="mx-auto hidden xl:block"
    >
      <NavigationMenu.List className="flex items-center">
        {simple("about")}
        {mega(megaMenus[0])}
        {mega(megaMenus[1])}
        {simple("accessories")}
        {mega(megaMenus[2])}
        {mega(megaMenus[3])}
        {simple("energy")}
      </NavigationMenu.List>

      {/* Panel mega menu trải hết chiều ngang, ngay dưới header */}
      <div className="absolute inset-x-0 top-full">
        <NavigationMenu.Viewport className="w-full overflow-hidden border-t border-line bg-white shadow-lg data-[state=closed]:hidden" />
      </div>
    </NavigationMenu.Root>
  );
}

/**
 * usePathname cần Suspense khi trang có param chưa biết lúc build (vd. trang 404 catch-all),
 * xem node_modules/next/dist/docs/.../use-pathname.md. Chỉ bọc phần cần pathname.
 */
function ActiveDesktopNav(props: DesktopNavProps) {
  return <DesktopNav pathname={usePathname()} {...props} />;
}

/**
 * Header dính (SPEC F-01). Desktop >= 1280px: menu ngang + 4 mega menu.
 * Nhỏ hơn: logo + tài khoản + hamburger mở drawer.
 * Bàn phím: Tab tới mục menu, Enter/Space mở, mũi tên di chuyển, Esc đóng (Radix NavigationMenu).
 */
export function SiteHeader() {
  const t = useTranslations("Nav");
  const [openMenu, setOpenMenu] = useState("");

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="mx-auto flex h-header max-w-[1600px] items-center gap-4 px-4 md:px-6">
          <Link href="/" aria-label={t("home")} className="shrink-0 rounded-xs">
            <Logo />
          </Link>

          <Suspense
            fallback={<DesktopNav pathname="" value={openMenu} onValueChange={setOpenMenu} />}
          >
            <ActiveDesktopNav value={openMenu} onValueChange={setOpenMenu} />
          </Suspense>

          <div className="ml-auto flex items-center gap-2 xl:ml-0">
            <LocaleSwitcher className="hidden lg:flex" />
            {/* TODO(T-21): mở modal đăng nhập (F-03) thay vì chuyển trang */}
            <Link
              href="/tai-khoan/xe-cua-toi"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-10 px-3")}
            >
              <User className="sm:hidden" aria-hidden />
              <span className="sr-only sm:not-sr-only">{t("account")}</span>
            </Link>
            <Link
              href="/lai-thu"
              className={cn(buttonVariants({ size: "sm" }), "hidden h-11 px-5 sm:inline-flex")}
            >
              {t("links.testDrive")}
            </Link>
            <MobileDrawer
              trigger={
                <Button variant="ghost" size="icon" aria-label={t("openMenu")} className="size-11">
                  <Menu className="size-6!" aria-hidden />
                </Button>
              }
            />
          </div>
        </div>
      </header>

      {/* Lớp phủ khi mega menu mở; bấm ra ngoài để đóng */}
      {openMenu && (
        <div
          aria-hidden
          onClick={() => setOpenMenu("")}
          className="fixed inset-0 top-header z-30 bg-black/30 backdrop-blur-[2px] motion-safe:animate-[fade-in_150ms_ease-out]"
        />
      )}
    </>
  );
}
