import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProfileForms } from "@/components/account/profile-forms";
import type { AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tai-khoan/thong-tin">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.profile" });
  return { title: t("metaTitle") };
}

export default async function Page({ params }: PageProps<"/[locale]/tai-khoan/thong-tin">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.profile" });
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold text-ink">{t("title")}</h1>
      <ProfileForms />
    </>
  );
}
