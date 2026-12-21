import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { NewsCard } from "@/components/news/news-card";
import {
  NEWS,
  NEWS_CATEGORY_LABEL,
  findArticle,
  formatNewsDate,
  newsByCategory,
} from "@/data/news";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

export function generateStaticParams() {
  return NEWS.map((a) => ({ category: a.category, slug: a.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tin-tuc/[category]/[slug]">): Promise<Metadata> {
  const { locale, category, slug } = await params;
  const a = findArticle(category, slug);
  if (!a) return {};
  const l = locale as AppLocale;
  return {
    title: a.title[l],
    description: a.excerpt[l],
    openGraph: { images: [a.image] },
  };
}

/** Đọc params trong Suspense (giống trang chi tiết ô tô) để chuyển trang ở client vẫn tức thì */
export default function Page({ params }: PageProps<"/[locale]/tin-tuc/[category]/[slug]">) {
  return (
    <Suspense fallback={<ArticleSkeleton />}>
      <ArticleRoute params={params} />
    </Suspense>
  );
}

function ArticleSkeleton() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:py-14">
      <div className="mx-auto h-24 max-w-3xl animate-pulse rounded-lg bg-surface" />
      <div className="mt-8 aspect-[16/9] animate-pulse rounded-lg bg-surface" />
    </main>
  );
}

async function ArticleRoute({
  params,
}: {
  params: PageProps<"/[locale]/tin-tuc/[category]/[slug]">["params"];
}) {
  const { locale: raw, category, slug } = await params;
  const locale = raw as AppLocale;
  setRequestLocale(locale);
  const article = findArticle(category, slug);
  if (!article) notFound();
  const related = newsByCategory(article.category)
    .filter((a) => a.slug !== article.slug)
    .slice(0, 3);
  const label = NEWS_CATEGORY_LABEL[article.category][locale];

  return (
    <main className="flex-1 bg-white">
      <article>
        <header className="mx-auto w-full max-w-3xl px-4 pt-8 sm:pt-12">
          <Link
            href={`/tin-tuc/${article.category}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-brand"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {label}
          </Link>
          <h1 className="mt-4 text-3xl leading-tight font-light text-ink md:text-[2.75rem]">
            {article.title[locale]}
          </h1>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <CalendarDays className="size-4" aria-hidden />
            <time dateTime={article.date}>{formatNewsDate(article.date, locale)}</time>
          </p>
        </header>
        <div className="mx-auto mt-8 w-full max-w-5xl px-4">
          <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-surface">
            <Image
              src={article.image}
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="object-cover"
            />
          </div>
        </div>
        <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
          <p className="text-xl leading-relaxed font-light text-ink">{article.excerpt[locale]}</p>
          <div className="mt-6 space-y-5 text-base leading-relaxed text-body md:text-lg">
            {article.body[locale].map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="bg-surface py-12 md:py-16">
          <div className="mx-auto w-full max-w-7xl px-4">
            <h2 className="text-2xl font-light text-ink md:text-3xl">
              {locale === "vi" ? "Bài viết liên quan" : "Related articles"}
            </h2>
            <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((a) => (
                <NewsCard key={a.slug} article={a} locale={locale} />
              ))}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
