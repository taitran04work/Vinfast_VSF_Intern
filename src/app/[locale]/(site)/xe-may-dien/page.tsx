import { use } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ListingPage } from "@/components/listing/listing-page";
import type { AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/xe-may-dien">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Listing.scooters" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default function Page({ params }: PageProps<"/[locale]/xe-may-dien">) {
  setRequestLocale(use(params).locale as AppLocale);
  return <ListingPage kind="scooters" />;
}
