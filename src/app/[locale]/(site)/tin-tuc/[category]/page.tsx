import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { NewsCard, NewsFeatured, NewsTabs } from "@/components/news/news-card";
import { NEWS_CATEGORIES, NEWS_CATEGORY_LABEL, isNewsCategory, newsByCategory } from "@/data/news";
import type { AppLocale } from "@/i18n/routing";

export function generateStaticParams() {
  return NEWS_CATEGORIES.map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tin-tuc/[category]">): Promise<Metadata> {
  const { locale, category } = await params;
  if (!isNewsCategory(category)) return {};
  const l = locale as AppLocale;
  const label = NEWS_CATEGORY_LABEL[category][l];
  return {
    title: `${l === "vi" ? "Tin tức" : "News"} · ${label}`,
    description:
      l === "vi"
        ? `Tin tức mới nhất về ${label.toLowerCase()} từ VinFast.`
        : `The latest ${label.toLowerCase()} from VinFast.`,
  };
}

/** Đọc params trong Suspense (giống trang chi tiết ô tô) để chuyển trang ở client vẫn tức thì */
export default function Page({ params }: PageProps<"/[locale]/tin-tuc/[category]">) {
  return (
    <Suspense fallback={<NewsSkeleton />}>
      <NewsCategoryRoute params={params} />
    </Suspense>
  );
}

function NewsSkeleton() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:py-14">
      <div className="h-12 w-48 animate-pulse rounded-lg bg-surface" />
      <div className="mt-8 h-[22rem] animate-pulse rounded-lg bg-surface" />
    </main>
  );
}

async function NewsCategoryRoute({
  params,
}: {
  params: PageProps<"/[locale]/tin-tuc/[category]">["params"];
}) {
  const { locale: raw, category } = await params;
  const locale = raw as AppLocale;
  setRequestLocale(locale);
  if (!isNewsCategory(category)) notFound();
  const [featured, ...rest] = newsByCategory(category);

  return (
    <main className="flex-1 bg-white">
      <section className="mx-auto w-full max-w-7xl px-4 pt-10 pb-6 sm:pt-14">
        <h1 className="text-4xl font-light text-ink md:text-5xl">
          {locale === "vi" ? "Tin tức" : "News"}
        </h1>
        <div className="mt-6">
          <NewsTabs active={category} locale={locale} />
        </div>
      </section>
      <section className="mx-auto w-full max-w-7xl px-4 pb-16">
        {featured && <NewsFeatured article={featured} locale={locale} />}
        {rest.length > 0 && (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((a) => (
              <NewsCard key={a.slug} article={a} locale={locale} />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
