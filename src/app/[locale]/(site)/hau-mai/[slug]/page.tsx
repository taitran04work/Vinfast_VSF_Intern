import type { Metadata } from "next";
import { ContentSlugRoute, contentMetadata } from "@/components/content/content-route";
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

export default function Page({ params }: PageProps<"/[locale]/hau-mai/[slug]">) {
  return <ContentSlugRoute params={params} collection="hau-mai" />;
}
