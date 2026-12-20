import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { DepositFlow } from "@/components/deposit/deposit-flow";
import type { DepositKind } from "@/components/deposit/types";
import { getLocations, getModels, getProvinces } from "@/lib/catalog";

/**
 * Khung chung của /dat-coc/o-to và /dat-coc/xe-may-dien (F-20). Danh mục lấy qua src/lib/catalog (cache);
 * phần chọn xe đọc lựa chọn trên URL nên nằm trong Suspense, phần còn lại của trang vẫn prerender tĩnh.
 */
export async function DepositPage({ kind }: { kind: DepositKind }) {
  const t = await getTranslations("Deposit");
  const models =
    kind === "cars"
      ? [...(await getModels({ type: "car" })), ...(await getModels({ type: "bus" }))]
      : await getModels({ type: "scooter" });
  const showrooms = await getLocations({
    type: kind === "cars" ? "showroom_car" : "showroom_scooter",
  });
  // Chỉ mẫu có đủ dữ liệu để đặt cọc
  const orderable = models.filter(
    (m) => m.variants.length > 0 && m.colors.some((c) => c.type === "exterior"),
  );

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="mb-8 text-3xl font-semibold text-ink">
        {kind === "cars" ? t("title") : t("titleScooter")}
      </h1>
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-sm bg-surface" />}>
        <DepositFlow
          kind={kind}
          models={orderable}
          provinces={getProvinces()}
          showrooms={showrooms}
        />
      </Suspense>
    </main>
  );
}
