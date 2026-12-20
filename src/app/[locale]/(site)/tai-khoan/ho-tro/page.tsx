import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SupportTickets } from "@/components/account/support-tickets";
import type { AppLocale } from "@/i18n/routing";
import { getLocations, getProvinces } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tai-khoan/ho-tro">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.support" });
  return { title: t("metaTitle") };
}

/** Yêu cầu hỗ trợ (F-43). Danh sách lấy ở client qua API; tỉnh và địa điểm lấy từ danh mục. */
export default async function Page({ params }: PageProps<"/[locale]/tai-khoan/ho-tro">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.support" });
  const locations = await getLocations({
    type: [
      "service_car",
      "service_car_partner",
      "service_bus",
      "service_gsm",
      "service_scooter",
      "charging_car",
      "charging_scooter",
      "battery_swap",
    ],
  });
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold text-ink">{t("heading")}</h1>
      <SupportTickets provinces={getProvinces()} locations={locations} />
    </>
  );
}
