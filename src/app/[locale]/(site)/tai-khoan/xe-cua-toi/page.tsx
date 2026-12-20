import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyVehicles } from "@/components/account/my-vehicles";
import type { AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tai-khoan/xe-cua-toi">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.vehicles" });
  return { title: t("metaTitle") };
}

export default async function Page({ params }: PageProps<"/[locale]/tai-khoan/xe-cua-toi">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.vehicles" });
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold text-ink">{t("title")}</h1>
      <MyVehicles />
    </>
  );
}
