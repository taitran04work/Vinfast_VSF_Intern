import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ContentRoute, contentMetadata } from "@/components/content/content-route";
import type { AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/gioi-thieu">): Promise<Metadata> {
  const { locale } = await params;
  return contentMetadata({ locale: locale as AppLocale, collection: "trang", slug: "gioi-thieu" });
}

export default async function Page({ params }: PageProps<"/[locale]/gioi-thieu">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  return <ContentRoute locale={locale as AppLocale} collection="trang" slug="gioi-thieu" />;
}
