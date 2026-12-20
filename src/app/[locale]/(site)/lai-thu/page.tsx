import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TestDriveForm } from "@/components/booking/test-drive-form";
import type { AppLocale } from "@/i18n/routing";
import { getBookingConfig, getModels, getProvinces } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/lai-thu">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Booking.testDrive" });
  return { title: t("metaTitle"), description: t("description") };
}

/** Đăng ký lái thử (F-21). Form đọc `?model=` ở client nên nằm trong Suspense. */
export default async function Page({ params }: PageProps<"/[locale]/lai-thu">) {
  const locale = (await params).locale as AppLocale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Booking.testDrive" });
  const vehicles = [
    ...(await getModels({ type: "car" })),
    ...(await getModels({ type: "scooter" })),
  ];
  const models = vehicles.map((m) => ({
    slug: m.slug,
    name: m.name,
  }));
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:py-14">
      <h1 className="text-3xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-2 mb-8 text-body">{t("description")}</p>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-sm bg-surface" />}>
        <TestDriveForm
          models={models}
          provinces={getProvinces()}
          timeslots={getBookingConfig().timeslots}
        />
      </Suspense>
    </main>
  );
}
