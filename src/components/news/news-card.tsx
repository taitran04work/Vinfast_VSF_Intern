import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  NEWS_CATEGORIES,
  NEWS_CATEGORY_LABEL,
  formatNewsDate,
  type NewsArticle,
  type NewsCategory,
  type NewsLocale,
} from "@/data/news";
import { cn } from "@/lib/utils";

export const articleHref = (a: NewsArticle) => `/tin-tuc/${a.category}/${a.slug}`;

/** Tab chuyển giữa 3 chuyên mục tin tức */
export function NewsTabs({ active, locale }: { active: NewsCategory; locale: NewsLocale }) {
  return (
    <nav
      aria-label={locale === "vi" ? "Chuyên mục" : "Categories"}
      className="-mx-4 overflow-x-auto px-4"
    >
      <ul className="flex w-max gap-2">
        {NEWS_CATEGORIES.map((c) => (
          <li key={c}>
            <Link
              href={`/tin-tuc/${c}`}
              aria-current={c === active ? "page" : undefined}
              className={cn(
                "inline-flex h-10 items-center rounded-full border px-5 text-sm whitespace-nowrap transition-colors",
                c === active
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-white text-ink hover:border-brand hover:text-brand",
              )}
            >
              {NEWS_CATEGORY_LABEL[c][locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function NewsCard({ article, locale }: { article: NewsArticle; locale: NewsLocale }) {
  return (
    <li className="group flex flex-col overflow-hidden rounded-lg bg-white ring-1 ring-line transition-shadow hover:shadow-lg">
      <Link href={articleHref(article)} className="flex flex-1 flex-col">
        <div className="relative aspect-[16/10] overflow-hidden bg-surface">
          <Image
            src={article.image}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
          />
        </div>
        <div className="flex flex-1 flex-col p-5">
          <time dateTime={article.date} className="text-xs text-muted">
            {formatNewsDate(article.date, locale)}
          </time>
          <h3 className="mt-2 line-clamp-2 text-lg leading-snug font-medium text-ink group-hover:text-brand">
            {article.title[locale]}
          </h3>
          <p className="mt-2 line-clamp-2 text-sm text-body">{article.excerpt[locale]}</p>
          <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-brand">
            {locale === "vi" ? "Đọc tiếp" : "Read more"}
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden
            />
          </span>
        </div>
      </Link>
    </li>
  );
}

/** Bài nổi bật: ảnh lớn bên trái, chữ bên phải (xếp dọc trên mobile) */
export function NewsFeatured({ article, locale }: { article: NewsArticle; locale: NewsLocale }) {
  return (
    <Link
      href={articleHref(article)}
      className="group grid overflow-hidden rounded-lg bg-surface md:grid-cols-[3fr_2fr]"
    >
      <div className="relative aspect-[16/9] overflow-hidden md:aspect-auto md:min-h-[22rem]">
        <Image
          src={article.image}
          alt=""
          fill
          priority
          sizes="(max-width: 768px) 100vw, 60vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
        />
      </div>
      <div className="flex flex-col justify-center p-6 md:p-10">
        <span className="text-xs font-semibold tracking-wider text-brand uppercase">
          {locale === "vi" ? "Nổi bật" : "Featured"}
        </span>
        <h2 className="mt-3 text-2xl leading-tight font-light text-ink md:text-3xl">
          {article.title[locale]}
        </h2>
        <p className="mt-3 text-body">{article.excerpt[locale]}</p>
        <div className="mt-6 flex items-center justify-between gap-4">
          <time dateTime={article.date} className="text-sm text-muted">
            {formatNewsDate(article.date, locale)}
          </time>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-brand">
            {locale === "vi" ? "Đọc tiếp" : "Read more"}
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-1"
              aria-hidden
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
