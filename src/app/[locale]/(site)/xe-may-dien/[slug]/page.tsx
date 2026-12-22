import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ScooterDetailPage } from "@/components/scooter-detail/scooter-detail-page";
import type { AppLocale } from "@/i18n/routing";
import { getModel, getModels, getProvinces } from "@/lib/catalog";

/**
 * Trang chi tiết xe máy điện. Mọi xe máy trong danh mục lúc build được prerender; slug lạ: proxy.ts chuyển
 * sang 404 trước khi stream (cacheComponents không có dynamicParams), notFound() là lớp dự phòng.
 */
export async function generateStaticParams() {
  return (await getModels({ type: "scooter" })).map((m) => ({ slug: m.slug }));
}

async function findScooter(slug: string) {
  const model = await getModel(slug);
  return model?.type === "scooter" ? model : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/xe-may-dien/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const model = await findScooter(slug);
  if (!model) return {};
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "CarDetail" });
  return {
    title: t("metaTitle", { name: model.name }),
    description: t("metaDescription", { name: model.name }),
    openGraph: { images: model.image ? [model.image] : [] },
  };
}

export default function Page({ params }: PageProps<"/[locale]/xe-may-dien/[slug]">) {
  return (
    <Suspense fallback={<ScooterDetailSkeleton />}>
      <ScooterRoute params={params} />
    </Suspense>
  );
}

async function ScooterRoute({
  params,
}: {
  params: PageProps<"/[locale]/xe-may-dien/[slug]">["params"];
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale as AppLocale);
  const model = await findScooter(slug);
  if (!model) notFound();
  const all = await getModels({ type: "scooter" });
  // Mẫu xe khác: ưu tiên cùng phân khúc, thiếu thì lấy thêm phân khúc khác, tối đa 4
  const others = all.filter((m) => m.slug !== model.slug);
  const related = [
    ...others.filter((m) => m.group === model.group),
    ...others.filter((m) => m.group !== model.group),
  ].slice(0, 4);
  return <ScooterDetailPage model={model} related={related} provinces={getProvinces()} />;
}

function ScooterDetailSkeleton() {
  return (
    <main aria-busy="true">
      <div className="min-h-[560px] animate-pulse bg-surface md:min-h-[calc(100svh-var(--spacing-header))]" />
    </main>
  );
}
