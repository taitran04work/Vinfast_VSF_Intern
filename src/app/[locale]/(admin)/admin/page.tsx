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
 * Quản trị (F-50): thống kê, đơn, lịch hẹn, hỗ trợ, lead; danh mục xe, địa điểm, voucher, phí và gói vay.
 * Không dùng khung site công khai (xem (admin)/layout.tsx). Chưa đăng nhập thì hiện màn hình đăng nhập
 * ngay tại đây; API kiểm tra role admin ở mọi endpoint.
 */
export default async function Page({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  return <AdminApp provinces={getProvinces()} />;
}
