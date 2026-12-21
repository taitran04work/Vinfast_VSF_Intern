import { Suspense } from "react";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import {
  ScooterCost,
  ScooterCostFromParams,
  type ScooterOption,
} from "@/components/tools/scooter-cost";
import type { AppLocale } from "@/i18n/routing";
import { getModels } from "@/lib/catalog";

const COPY = {
  title: { vi: "Tính chi phí sử dụng xe máy điện", en: "E-scooter running cost calculator" },
  lead: {
    vi: "So sánh chi phí hằng tháng giữa xe máy điện VinFast và xe xăng.",
    en: "Compare the monthly cost of a VinFast e-scooter with a petrol motorbike.",
  },
} as const;

/** Ước tính điện năng tiêu thụ (kWh/100 km) theo công suất động cơ khi danh mục không có số liệu */
function kwhPer100(maxPower: unknown): number {
  const w = typeof maxPower === "number" ? maxPower : 0;
  if (!w) return 1.8;
  if (w <= 1000) return 1.2;
  if (w <= 2500) return 1.6;
  if (w <= 3500) return 1.9;
  if (w <= 5500) return 2.4;
  return 3;
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/du-toan/xe-may-dien">): Promise<Metadata> {
  const l = (await params).locale as AppLocale;
  return { title: COPY.title[l], description: COPY.lead[l] };
}

/** `?model=` chỉ đọc được ở trình duyệt nên phần đọc tham số nằm trong Suspense (như trang trả góp) */
export default async function Page({ params }: PageProps<"/[locale]/du-toan/xe-may-dien">) {
  const locale = (await params).locale as AppLocale;
  setRequestLocale(locale);
  const models: ScooterOption[] = (await getModels({ type: "scooter" })).map((m) => ({
    slug: m.slug,
    name: m.name,
    price: m.basePrice,
    image: m.image,
    rangeKm: m.rangeKm,
    kwhPer100: kwhPer100(m.specs?.maxPower ?? m.specs?.motorPower),
  }));

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:py-14">
      <h1 className="text-3xl leading-tight font-light text-ink md:text-5xl">
        {COPY.title[locale]}
      </h1>
      <p className="mt-3 mb-8 max-w-2xl text-body">{COPY.lead[locale]}</p>
      <Suspense fallback={<ScooterCost models={models} />}>
        <ScooterCostFromParams models={models} />
      </Suspense>
    </main>
  );
}
