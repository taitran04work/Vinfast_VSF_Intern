import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LoanEstimator, LoanEstimatorFromParams } from "@/components/tools/loan-estimator";
import type { AppLocale } from "@/i18n/routing";
import { getLoanConfig, getModels } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/du-toan/tra-gop">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Tools.loan" });
  return { title: t("metaTitle"), description: t("description") };
}

/**
 * Dự toán trả góp (F-26). Gói vay lấy từ danh mục (admin sửa được, cache theo tag). `?model=&variant=` chỉ
 * đọc được ở trình duyệt, nên phần đọc tham số nằm trong Suspense; fallback là công cụ với lựa chọn
 * mặc định để HTML tĩnh vẫn dùng được ngay.
 */
export default async function Page({ params }: PageProps<"/[locale]/du-toan/tra-gop">) {
  const locale = (await params).locale as AppLocale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Tools.loan" });
  const props = {
    models: [...(await getModels({ type: "car" })), ...(await getModels({ type: "scooter" }))],
    loans: await getLoanConfig(),
  };
  return (
    // data-motion-skip: công cụ cập nhật liên tục, hiệu ứng cuộn sẽ ghi đè con số React đang hiển thị
    <main data-motion-skip className="flex-1 bg-surface-2">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-12">
        <h1 className="text-center heading-section">{t("title")}</h1>
        <p className="mx-auto mt-3 mb-8 max-w-2xl text-center text-body">{t("description")}</p>
        <Suspense fallback={<LoanEstimator {...props} />}>
          <LoanEstimatorFromParams {...props} />
        </Suspense>
      </div>
    </main>
  );
}
