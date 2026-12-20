import { use } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { DepositPage } from "../deposit-page";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dat-coc/xe-may-dien">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Deposit" });
  return { title: t("metaTitleScooter") };
}

export default function Page({ params }: PageProps<"/[locale]/dat-coc/xe-may-dien">) {
  setRequestLocale(use(params).locale as AppLocale);
  return <DepositPage kind="scooters" />;
}
