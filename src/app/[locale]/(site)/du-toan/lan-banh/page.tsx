import { use } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OnRoadEstimator } from "@/components/tools/on-road-estimator";
import type { AppLocale } from "@/i18n/routing";
import { getFeeConfig, getModels, getProvinces } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/du-toan/lan-banh">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Tools.onRoad" });
  return { title: t("metaTitle"), description: t("description") };
}

/** Dự toán chi phí lăn bánh (F-25). Biểu phí theo tỉnh đọc lúc build từ data/catalog/fees.json. */
export default function Page({ params }: PageProps<"/[locale]/du-toan/lan-banh">) {
  const locale = use(params).locale as AppLocale;
  setRequestLocale(locale);
  const t = use(getTranslations({ locale, namespace: "Tools.onRoad" }));
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:py-10">
      <h1 className="text-3xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-2 mb-6 text-body">{t("description")}</p>
      <OnRoadEstimator
        cars={getModels({ type: "car" })}
        scooters={getModels({ type: "scooter" })}
        provinces={getProvinces()}
        fees={getFeeConfig()}
      />
    </main>
  );
}
