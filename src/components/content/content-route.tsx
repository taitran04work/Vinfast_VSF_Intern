import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { AppLocale } from "@/i18n/routing";
import { loadContent, type ContentCollection } from "@/lib/content";
import { ContentPage } from "./content-page";

type Args = { locale: AppLocale; collection: ContentCollection; slug: string };

/** Dùng chung cho các route nội dung: /hau-mai/[slug], /pin-tram-sac/[slug], /gioi-thieu, /dieu-khoan */
export async function contentMetadata({ locale, collection, slug }: Args): Promise<Metadata> {
  const content = await loadContent(locale, collection, slug);
  return content ? { title: content.meta.title, description: content.meta.description } : {};
}

export async function ContentRoute({ locale, collection, slug }: Args) {
  const content = await loadContent(locale, collection, slug);
  if (!content) notFound();
  return <ContentPage {...content} />;
}
