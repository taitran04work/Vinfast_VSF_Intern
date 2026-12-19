import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { allowIndexing } from "@/lib/site";
import { Toaster } from "@/components/ui/toast";
import { mulish } from "../fonts";
import "../globals.css";

// Root layout của app (mọi trang đều nằm dưới /[locale]).
// Sinh sẵn /vi và /en lúc build để trang được render tĩnh.
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: { default: t("title"), template: `%s | ${t("siteName")}` },
    description: t("description"),
    // Bài tập: không cho máy tìm kiếm index (SPEC NF-07), xem src/lib/site.ts
    robots: allowIndexing ? undefined : { index: false, follow: false },
    alternates: {
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])),
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  // Cho next-intl biết ngôn ngữ của request để các trang con render tĩnh được
  setRequestLocale(locale);

  return (
    // suppressHydrationWarning: script của banner thực tập gắn data-intern-banner lên <html> trước khi React chạy
    <html
      lang={locale}
      className={`${mulish.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          {children}
          <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
