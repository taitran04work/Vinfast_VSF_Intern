import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AfterSalesShowcase } from "@/components/home/after-sales-showcase";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { RevealSection } from "@/components/home/reveal-section";
import {
  AccessoriesSection,
  EcosystemSection,
  ToolsSection,
} from "@/components/home/static-sections";
import { VehicleShowcase } from "@/components/home/vehicle-showcase";
import { carGroups, heroSlides, scooterGroups } from "@/data/home";
import type { AppLocale } from "@/i18n/routing";
import { withCatalog } from "@/lib/catalog";
import type { ShowcaseGroup } from "@/data/home";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Metadata" });
  // Trang chủ dùng tiêu đề đầy đủ, không ghép template "%s | ..."
  return { title: { absolute: t("title") } };
}

/** Trang chủ (SPEC F-10), thứ tự section giống vinfastauto.com/vn_vi. */
export default async function Home({ params }: PageProps<"/[locale]">) {
  const locale = (await params).locale as AppLocale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Home" });
  // Giá "từ" và xe đang bán lấy theo danh mục (admin sửa được)
  const sync = (groups: ShowcaseGroup[]) =>
    Promise.all(
      groups.map(async (g) => ({
        ...g,
        items: await withCatalog(g.items, (v) => v.href.split("/").pop()!),
      })),
    );

  return (
    <main>
      <h1 className="sr-only">{t("title")}</h1>
      <HeroCarousel slides={heroSlides} />
      <VehicleShowcase groups={await sync(carGroups)} kind="cars" />
      <VehicleShowcase groups={await sync(scooterGroups)} kind="scooters" />
      <AfterSalesShowcase />
      <RevealSection />
      <EcosystemSection />
      <ToolsSection />
      <AccessoriesSection />
    </main>
  );
}
