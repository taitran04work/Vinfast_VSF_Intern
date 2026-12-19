import { use } from "react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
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

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Metadata" });
  // Trang chủ dùng tiêu đề đầy đủ, không ghép template "%s | ..."
  return { title: { absolute: t("title") } };
}

/** Trang chủ (SPEC F-10), thứ tự section giống vinfastauto.com/vn_vi. */
export default function Home({ params }: PageProps<"/[locale]">) {
  setRequestLocale(use(params).locale as AppLocale);
  const t = useTranslations("Home");

  return (
    <main>
      <h1 className="sr-only">{t("title")}</h1>
      <HeroCarousel slides={heroSlides} />
      <VehicleShowcase groups={carGroups} kind="cars" />
      <VehicleShowcase groups={scooterGroups} kind="scooters" />
      <AfterSalesShowcase />
      <RevealSection />
      <EcosystemSection />
      <ToolsSection />
      <AccessoriesSection />
    </main>
  );
}
