import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ContentRoute, contentMetadata } from "@/components/content/content-route";
import type { AppLocale } from "@/i18n/routing";
import { contentParams } from "@/lib/content";

export function generateStaticParams() {
  return contentParams("hau-mai");
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/hau-mai/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  return contentMetadata({ locale: locale as AppLocale, collection: "hau-mai", slug });
}

export default async function Page({ params }: PageProps<"/[locale]/hau-mai/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale as AppLocale);
  return <ContentRoute locale={locale as AppLocale} collection="hau-mai" slug={slug} />;
}
