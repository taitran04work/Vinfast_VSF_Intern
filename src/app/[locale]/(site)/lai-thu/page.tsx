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
    type: m.type === "car" ? ("car" as const) : ("scooter" as const),
    image: m.image,
  }));
  return (
    // data-motion-skip: form tương tác, không để hiệu ứng cuộn đụng vào phần tử React đang đổi
    <main data-motion-skip className="flex-1 bg-surface-2">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-12">
        <h1 className="text-center heading-section">{t("title")}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-center text-body">{t("description")}</p>
        <p className="mx-auto mt-1 mb-8 max-w-2xl text-center text-sm text-muted">{t("license")}</p>
        <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-lg bg-surface" />}>
          <TestDriveForm
            models={models}
            provinces={getProvinces()}
            timeslots={getBookingConfig().timeslots}
          />
        </Suspense>
      </div>
    </main>
  );
}
