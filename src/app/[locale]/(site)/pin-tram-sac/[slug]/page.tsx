import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ContentRoute, contentMetadata } from "@/components/content/content-route";
import type { AppLocale } from "@/i18n/routing";
import { contentParams } from "@/lib/content";

export function generateStaticParams() {
  return contentParams("pin-tram-sac");
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/pin-tram-sac/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  return contentMetadata({ locale: locale as AppLocale, collection: "pin-tram-sac", slug });
}

export default async function Page({ params }: PageProps<"/[locale]/pin-tram-sac/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale as AppLocale);
  return <ContentRoute locale={locale as AppLocale} collection="pin-tram-sac" slug={slug} />;
}
