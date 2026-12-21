import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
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

type SlugParams = Promise<{ locale: string; slug: string }>;

/**
 * Route nội dung có [slug] (/hau-mai, /pin-tram-sac): đọc params trong Suspense. Mọi slug đã prerender nên vào
 * thẳng vẫn có HTML đầy đủ, còn chuyển trang ở client thì khung chờ hiện ngay thay vì chặn điều hướng
 * (instant navigation, node_modules/next/dist/docs/app/guides/instant-navigation.md).
 */
export function ContentSlugRoute({
  params,
  collection,
}: {
  params: SlugParams;
  collection: ContentCollection;
}) {
  return (
    <Suspense fallback={<ContentSkeleton />}>
      <ResolvedContentRoute params={params} collection={collection} />
    </Suspense>
  );
}

async function ResolvedContentRoute({
  params,
  collection,
}: {
  params: SlugParams;
  collection: ContentCollection;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale as AppLocale);
  return <ContentRoute locale={locale as AppLocale} collection={collection} slug={slug} />;
}

/** Khung chờ cùng bố cục với ContentPage: tiêu đề giữa trang rồi các khối nội dung */
function ContentSkeleton() {
  return (
    <main aria-busy="true" className="bg-linear-to-b from-surface to-white to-60%">
      <div className="mx-auto flex max-w-[960px] flex-col items-center gap-4 px-4 pt-14 pb-10 md:pt-20">
        <div className="h-10 w-2/3 animate-pulse rounded-sm bg-line md:h-12" />
        <div className="h-5 w-1/2 animate-pulse rounded-sm bg-line" />
      </div>
      <div className="mx-auto flex max-w-[1100px] flex-col gap-2 px-4 pb-20 md:px-8">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-sm bg-white" />
        ))}
      </div>
    </main>
  );
}
