import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CarDetailPage } from "@/components/car-detail/car-detail-page";
import { carDetails } from "@/data/car-details";
import type { AppLocale } from "@/i18n/routing";
import { getModel, getModels } from "@/lib/catalog";

/**
 * Mọi ô tô trong danh mục lúc build được prerender; xe admin thêm sau đó render lúc có request đầu tiên. Slug lạ: proxy.ts chuyển sang 404 trước khi stream (cacheComponents
 * không có dynamicParams), notFound() bên dưới là lớp dự phòng.
 */
export async function generateStaticParams() {
  return (await getModels({ type: "car" })).map((m) => ({ slug: m.slug }));
}

async function findCar(slug: string) {
  const model = await getModel(slug);
  return model?.type === "car" ? model : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/o-to/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const model = await findCar(slug);
  if (!model) return {};
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "CarDetail" });
  const detail = carDetails[slug];
  return {
    title: t("metaTitle", { name: model.name }),
    description: detail
      ? `${detail.tagline[locale as AppLocale]}. ${t("metaDescription", { name: model.name })}`
      : t("metaDescription", { name: model.name }),
    openGraph: { images: detail ? [detail.hero.desktop] : model.image ? [model.image] : [] },
  };
}

/**
 * Đọc params trong Suspense: mọi slug đã prerender nên trang vào thẳng vẫn có HTML đầy đủ, còn khi chuyển
 * giữa các xe ở client thì khung chờ hiện ngay (instant navigation, docs/app/guides/instant-navigation.md).
 */
export default function Page({ params }: PageProps<"/[locale]/o-to/[slug]">) {
  return (
    <Suspense fallback={<CarDetailSkeleton />}>
      <CarRoute params={params} />
    </Suspense>
  );
}

async function CarRoute({ params }: { params: PageProps<"/[locale]/o-to/[slug]">["params"] }) {
  const { locale, slug } = await params;
  setRequestLocale(locale as AppLocale);
  const model = await findCar(slug);
  if (!model) notFound();
  return <CarDetailPage model={model} detail={carDetails[slug]} />;
}

function CarDetailSkeleton() {
  return (
    <main aria-busy="true">
      <div className="min-h-[560px] animate-pulse bg-surface md:min-h-[calc(100svh-var(--spacing-header))]" />
    </main>
  );
}
