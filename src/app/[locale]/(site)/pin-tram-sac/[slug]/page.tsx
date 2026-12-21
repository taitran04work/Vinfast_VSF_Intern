import type { Metadata } from "next";
import { ContentSlugRoute, contentMetadata } from "@/components/content/content-route";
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

export default function Page({ params }: PageProps<"/[locale]/pin-tram-sac/[slug]">) {
  return <ContentSlugRoute params={params} collection="pin-tram-sac" />;
}
