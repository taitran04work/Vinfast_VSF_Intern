import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomeHero } from "@/components/home/home-hero";
import { EcosystemPanel, StartPanel } from "@/components/home/home-panels";
import { JourneySection } from "@/components/home/journey-section";
import { RevealSection } from "@/components/home/reveal-section";
import { Showroom, type ShowroomItem } from "@/components/home/showroom";
import { PanelPager } from "@/components/motion/panel-pager";
import {
  carGroups,
  homeHeroSlides,
  scooterGroups,
  showroomCars,
  showroomScooters,
  type ShowcaseGroup,
} from "@/data/home";
import type { AppLocale } from "@/i18n/routing";
import { withCatalog } from "@/lib/catalog";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Metadata" });
  // Trang chủ dùng tiêu đề đầy đủ, không ghép template "%s | ..."
  return { title: { absolute: t("title") } };
}

const slugOf = (href: string) => href.split("/").pop()!;

/** Mẫu xe cho phòng trưng bày: giá và trạng thái đang bán theo danh mục (admin sửa được), giữ thứ tự `slugs` */
async function showroomItems(groups: ShowcaseGroup[], slugs: string[]): Promise<ShowroomItem[]> {
  const items = await withCatalog(
    groups.flatMap((g) => g.items),
    (v) => slugOf(v.href),
  );
  return slugs.flatMap((slug) => {
    const v = items.find((i) => slugOf(i.href) === slug);
    return v ? [{ slug, ...v }] : [];
  });
}

/**
 * Trang chủ (SPEC F-10): chuỗi panel toàn màn hình, lăn chuột là trượt sang panel kế tiếp
 * (PanelPager, chỉ trên màn hình lớn). Panel sáng / tối xen kẽ:
 * mở đầu → ô tô 3D → xe máy điện 3D → tương lai xanh → hành trình (lướt ngang) → hệ sinh thái → bắt đầu.
 */
export default async function Home({ params }: PageProps<"/[locale]">) {
  const locale = (await params).locale as AppLocale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Home" });
  const [cars, scooters] = await Promise.all([
    showroomItems(carGroups, showroomCars),
    showroomItems(scooterGroups, showroomScooters),
  ]);

  return (
    <main>
      <h1 className="sr-only">{t("title")}</h1>
      <HomeHero slides={homeHeroSlides} />
      {cars.length > 0 && <Showroom kind="cars" theme="light" items={cars} />}
      {scooters.length > 0 && <Showroom kind="scooters" theme="dark" items={scooters} />}
      <RevealSection />
      <JourneySection />
      <EcosystemPanel />
      <StartPanel />
      <PanelPager />
    </main>
  );
}
