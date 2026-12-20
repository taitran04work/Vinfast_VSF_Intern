"use client";

import { useTranslations } from "next-intl";
import { LoginPrompt } from "@/components/account/login-prompt";
import { useAuth } from "@/components/auth/auth-provider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Province } from "@/lib/catalog/types";
import { LocationsPanel } from "./locations";
import { SettingsPanel } from "./settings";
import { BookingsPanel, LeadsPanel, OrdersPanel, StatsPanel, TicketsPanel } from "./transactions";
import { VehiclesPanel } from "./vehicles";
import { VouchersPanel } from "./vouchers";

const TABS = [
  "overview",
  "orders",
  "bookings",
  "tickets",
  "leads",
  "vehicles",
  "locations",
  "vouchers",
  "settings",
] as const;

/**
 * Trang quản trị (F-50). Dữ liệu lấy ở client qua /api/v1/admin/* (API kiểm tra role admin); ở đây chỉ ẩn giao
 * diện với người không phải admin.
 */
export function AdminApp({ provinces }: { provinces: Province[] }) {
  const t = useTranslations("Admin");
  const { user } = useAuth();

  if (user === undefined) return <div className="h-96 animate-pulse rounded-sm bg-surface" />;
  if (user === null) return <LoginPrompt />;
  if (user.role !== "admin") {
    return <p className="rounded-sm border border-line p-6 text-body">{t("forbidden")}</p>;
  }

  return (
    <Tabs defaultValue="overview">
      <TabsList className="overflow-x-auto overflow-y-hidden">
        {TABS.map((tab) => (
          <TabsTrigger key={tab} value={tab} className="flex-none text-sm whitespace-nowrap">
            {t(`tabs.${tab}`)}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="overview">
        <StatsPanel />
      </TabsContent>
      <TabsContent value="orders">
        <OrdersPanel />
      </TabsContent>
      <TabsContent value="bookings">
        <BookingsPanel />
      </TabsContent>
      <TabsContent value="tickets">
        <TicketsPanel />
      </TabsContent>
      <TabsContent value="leads">
        <LeadsPanel />
      </TabsContent>
      <TabsContent value="vehicles">
        <VehiclesPanel />
      </TabsContent>
      <TabsContent value="locations">
        <LocationsPanel provinces={provinces} />
      </TabsContent>
      <TabsContent value="vouchers">
        <VouchersPanel />
      </TabsContent>
      <TabsContent value="settings">
        <SettingsPanel />
      </TabsContent>
    </Tabs>
  );
}
