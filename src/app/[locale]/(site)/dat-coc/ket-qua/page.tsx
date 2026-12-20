import { use, Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DepositResult } from "@/components/deposit/deposit-result";
import type { AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dat-coc/ket-qua">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Deposit.result" });
  return { title: t("metaTitle"), robots: { index: false } };
}

/** Kết quả đặt cọc (?code=). Trạng thái lấy từ API ở client, không tin tham số trên URL. */
export default function Page({ params }: PageProps<"/[locale]/dat-coc/ket-qua">) {
  setRequestLocale(use(params).locale as AppLocale);
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-12 sm:py-16">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-sm bg-surface" />}>
        <DepositResult />
      </Suspense>
    </main>
  );
}
