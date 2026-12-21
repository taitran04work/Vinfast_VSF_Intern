"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Tabs as TabsPrimitive } from "radix-ui";
import {
  CalendarCheck,
  Car,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  LogIn,
  LogOut,
  MapPin,
  Receipt,
  Settings,
  TicketPercent,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Logo } from "@/components/layout/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Province } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { LocationsPanel } from "./locations";
import { SettingsPanel } from "./settings";
import { BookingsPanel, LeadsPanel, OrdersPanel, StatsPanel, TicketsPanel } from "./transactions";
import { VehiclesPanel } from "./vehicles";
import { VouchersPanel } from "./vouchers";

type Tab =
  | "overview"
  | "orders"
  | "bookings"
  | "tickets"
  | "leads"
  | "vehicles"
  | "locations"
  | "vouchers"
  | "settings";

/** Menu bên trái: nhóm giao dịch rồi nhóm danh mục (CRUD) */
const GROUPS: { key: "transactions" | "catalog"; tabs: { key: Tab; icon: typeof Car }[] }[] = [
  {
    key: "transactions",
    tabs: [
      { key: "overview", icon: LayoutDashboard },
      { key: "orders", icon: Receipt },
      { key: "bookings", icon: CalendarCheck },
      { key: "tickets", icon: LifeBuoy },
      { key: "leads", icon: Inbox },
    ],
  },
  {
    key: "catalog",
    tabs: [
      { key: "vehicles", icon: Car },
      { key: "locations", icon: MapPin },
      { key: "vouchers", icon: TicketPercent },
      { key: "settings", icon: Settings },
    ],
  },
];

/**
 * Trang quản trị (F-50) dạng dashboard: sidebar + nội dung, không dùng header/footer của site công khai.
 * Dữ liệu lấy ở client qua /api/v1/admin/* (API kiểm tra role admin); ở đây chỉ ẩn giao diện với người
 * không phải admin.
 */
export function AdminApp({ provinces }: { provinces: Province[] }) {
  const t = useTranslations("Admin");
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");

  if (user === undefined) {
    return (
      <div className="grid flex-1 place-items-center">
        <div className="size-10 animate-spin rounded-full border-2 border-line border-t-brand" />
        <span className="sr-only">{t("loading")}</span>
      </div>
    );
  }
  if (user === null) return <AdminGate />;
  if (user.role !== "admin") return <AdminGate forbidden />;

  return (
    <TabsPrimitive.Root
      value={tab}
      onValueChange={(v) => setTab(v as Tab)}
      orientation="vertical"
      className="flex flex-1 flex-col lg:flex-row"
    >
      <Sidebar name={user.name} email={user.email} />

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <h1 className="mb-6 text-2xl font-semibold text-ink">{t(`tabs.${tab}`)}</h1>
        <TabsPrimitive.Content value="overview" className="focus-visible:outline-none">
          <StatsPanel />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="orders" className="focus-visible:outline-none">
          <OrdersPanel />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="bookings" className="focus-visible:outline-none">
          <BookingsPanel />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="tickets" className="focus-visible:outline-none">
          <TicketsPanel />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="leads" className="focus-visible:outline-none">
          <LeadsPanel />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="vehicles" className="focus-visible:outline-none">
          <VehiclesPanel />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="locations" className="focus-visible:outline-none">
          <LocationsPanel provinces={provinces} />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="vouchers" className="focus-visible:outline-none">
          <VouchersPanel />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="settings" className="focus-visible:outline-none">
          <SettingsPanel provinces={provinces} />
        </TabsPrimitive.Content>
      </main>
    </TabsPrimitive.Root>
  );
}

function Sidebar({ name, email }: { name: string; email: string }) {
  const t = useTranslations("Admin");
  const { logout } = useAuth();
  return (
    <aside className="flex shrink-0 flex-col border-b border-line bg-white lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:border-r lg:border-b-0">
      <div className="flex items-center gap-3 px-5 py-4 lg:py-6">
        <Logo />
        <span className="rounded-xs bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
          {t("badge")}
        </span>
      </div>

      {/* Màn nhỏ: một hàng cuộn ngang; từ lg: danh sách dọc theo nhóm */}
      <TabsPrimitive.List
        aria-label={t("title")}
        className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:gap-6 lg:overflow-y-auto lg:pb-6"
      >
        {GROUPS.map((group) => (
          <div key={group.key} className="flex gap-1 lg:flex-col">
            <p className="hidden px-3 pb-1 text-xs font-semibold tracking-wide text-muted uppercase lg:block">
              {t(`groups.${group.key}`)}
            </p>
            {group.tabs.map(({ key, icon: Icon }) => (
              <TabsPrimitive.Trigger
                key={key}
                value={key}
                className="flex min-h-10 shrink-0 items-center gap-3 rounded-xs px-3 text-sm whitespace-nowrap text-body transition-colors hover:bg-surface hover:text-ink data-[state=active]:bg-brand/10 data-[state=active]:font-semibold data-[state=active]:text-brand"
              >
                <Icon className="size-4.5" aria-hidden />
                {t(`tabs.${key}`)}
              </TabsPrimitive.Trigger>
            ))}
          </div>
        ))}
      </TabsPrimitive.List>

      <div className="hidden border-t border-line p-4 lg:block">
        <p className="truncate text-sm font-semibold text-ink">{name}</p>
        <p className="truncate text-xs text-muted">{email}</p>
        <div className="mt-3 flex flex-col gap-1">
          <Link
            href="/"
            target="_blank"
            className="flex min-h-9 items-center gap-2 rounded-xs px-2 text-sm text-body transition-colors hover:bg-surface hover:text-brand"
          >
            <ExternalLink className="size-4" aria-hidden />
            {t("viewSite")}
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex min-h-9 items-center gap-2 rounded-xs px-2 text-left text-sm text-body transition-colors hover:bg-surface hover:text-danger"
          >
            <LogOut className="size-4" aria-hidden />
            {t("logout")}
          </button>
        </div>
      </div>
    </aside>
  );
}

/** Chưa đăng nhập, hoặc đăng nhập bằng tài khoản không phải admin */
function AdminGate({ forbidden = false }: { forbidden?: boolean }) {
  const t = useTranslations("Admin");
  const locale = useLocale();
  const { openAuth, logout } = useAuth();
  return (
    <main className="grid flex-1 place-items-center px-4 py-12">
      <div className="w-full max-w-sm rounded-sm border border-line bg-white p-8 text-center shadow-sm">
        <Logo className="justify-center" />
        <h1 className="mt-6 text-xl font-semibold text-ink">{t("title")}</h1>
        <p className="mt-2 text-sm text-body">{forbidden ? t("forbidden") : t("loginHint")}</p>
        <div className="mt-6 flex flex-col gap-2">
          {forbidden ? (
            <Button onClick={() => void logout()}>
              <LogOut aria-hidden />
              {t("switchAccount")}
            </Button>
          ) : (
            <Button onClick={() => openAuth("login", `/${locale}/admin`)}>
              <LogIn aria-hidden />
              {t("login")}
            </Button>
          )}
          <Link href="/" className={cn(buttonVariants({ variant: "ghost" }))}>
            {t("backToSite")}
          </Link>
        </div>
      </div>
    </main>
  );
}
