import { use } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CarCompare } from "@/components/tools/car-compare";
import type { AppLocale } from "@/i18n/routing";
import { getCarSpecs, getModels } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/so-sanh">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Compare" });
  return { title: t("metaTitle"), description: t("description") };
}

/** So sánh xe (F-24). Xe và thông số đọc lúc build từ data/catalog, trang prerender tĩnh. */
export default function Page({ params }: PageProps<"/[locale]/so-sanh">) {
  const locale = use(params).locale as AppLocale;
  setRequestLocale(locale);
  const t = use(getTranslations({ locale, namespace: "Compare" }));
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:py-10">
      <h1 className="text-3xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-2 mb-6 text-body">{t("description")}</p>
      <CarCompare
        cars={getModels({ type: "car" })}
        specs={getCarSpecs()}
        initial={["vf-6", "vf-7", "vf-8"]}
      />
    </main>
  );
}
