import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ServiceForm } from "@/components/booking/service-form";
import type { AppLocale } from "@/i18n/routing";
import { getBookingConfig, getLocations, getModels, getProvinces } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dat-lich-dich-vu">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Booking.service" });
  return { title: t("metaTitle"), description: t("description") };
}

/** Đặt lịch dịch vụ bảo dưỡng (F-22). Cây dịch vụ và khung giờ đọc từ data/catalog/services.json. */
export default async function Page({ params }: PageProps<"/[locale]/dat-lich-dich-vu">) {
  const locale = (await params).locale as AppLocale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Booking.service" });
  const models = (await getModels()).map((m) => ({ slug: m.slug, name: m.name }));
  const workshops = await getLocations({
    type: ["service_car", "service_car_partner", "service_bus", "service_scooter"],
  });
  const { timeslots, groups } = getBookingConfig();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:py-14">
      <h1 className="text-3xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-2 mb-8 text-body">{t("description")}</p>
      <Suspense fallback={<div className="h-[48rem] animate-pulse rounded-sm bg-surface" />}>
        <ServiceForm
          models={models}
          provinces={getProvinces()}
          workshops={workshops}
          timeslots={timeslots}
          groups={groups}
        />
      </Suspense>
    </main>
  );
}
