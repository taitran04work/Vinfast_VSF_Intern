import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TransactionHistory } from "@/components/account/transaction-history";
import type { AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tai-khoan/lich-su-giao-dich">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.history" });
  return { title: t("metaTitle") };
}

export default async function Page({ params }: PageProps<"/[locale]/tai-khoan/lich-su-giao-dich">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.history" });
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold text-ink">{t("title")}</h1>
      <TransactionHistory />
    </>
  );
}
