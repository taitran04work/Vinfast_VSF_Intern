import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminApp } from "@/components/admin/admin-app";
import type { AppLocale } from "@/i18n/routing";
import { getProvinces } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/admin">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Admin" });
  return { title: t("metaTitle"), robots: { index: false } };
}

/**
 * Quản trị (F-50): đơn, lịch hẹn, hỗ trợ, lead; danh mục xe, địa điểm, voucher, phí và gói vay.
 * proxy.ts chuyển về modal đăng nhập khi thiếu cookie; API kiểm tra role admin ở mọi endpoint.
 */
export default async function Page({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Admin" });
  return (
    <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-8 sm:px-6 lg:py-10">
      <h1 className="mb-6 text-2xl font-semibold text-ink">{t("title")}</h1>
      <AdminApp provinces={getProvinces()} />
    </main>
  );
}
