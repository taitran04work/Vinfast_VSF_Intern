import { getTranslations } from "next-intl/server";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { homeTools } from "@/data/home";
import {
  type CatalogItem,
  carCatalog,
  carListingSlides,
  listingImages,
  scooterCatalog,
  scooterListingSlides,
} from "@/data/listing";
import { withCatalog } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { sectionScroll } from "./constants";
import { LeadForm } from "./lead-form";
import { ListingNav, type ListingNavItem } from "./listing-nav";
import {
  ListingTools,
  O2OSection,
  ProcessSection,
  TestDriveSection,
  type ListingTool,
} from "./listing-sections";
import { ValuesAccordion } from "./values-accordion";
import { VehicleCatalog } from "./vehicle-catalog";

const NAV: ListingNavItem[] = [
  { id: "san-pham", key: "products" },
  { id: "gioi-thieu", key: "about" },
  { id: "ho-tro", key: "support" },
  { id: "quy-trinh", key: "process" },
];

const homeIcon = (key: string) => homeTools.find((t) => t.key === key)!.icon;

const config = {
  cars: {
    slides: carListingSlides,
    items: carCatalog,
    groups: ["personal", "service"],
    showAll: false,
    tools: [
      { key: "compare", href: "/so-sanh", icon: listingImages.tools.compare },
      { key: "rollingCost", href: "/du-toan/lan-banh", icon: listingImages.tools.rollingCost },
      { key: "installment", href: "/du-toan/tra-gop", icon: listingImages.tools.installment },
    ],
  },
  scooters: {
    slides: scooterListingSlides,
    items: scooterCatalog,
    groups: ["premium", "mid", "basic"],
    showAll: true,
    tools: [
      { key: "usageCost", href: "/du-toan/xe-may-dien", icon: homeIcon("usageCost") },
      { key: "testDrive", href: "/lai-thu", icon: homeIcon("testDrive") },
      { key: "installment", href: "/du-toan/tra-gop", icon: listingImages.tools.installment },
    ],
  },
} satisfies Record<string, { tools: ListingTool[] } & Record<string, unknown>>;

/**
 * Trang danh sách dùng chung cho /o-to và /xe-may-dien (SPEC F-11), thứ tự section theo site gốc:
 * banner, tiêu đề, lưới xe, O2O, công cụ, lái thử, lợi thế, quy trình, form báo giá.
 * Bỏ khối "Tin tức & Ưu đãi" (tin tức làm sau, SPEC §2 #19) và "Khách hàng nói về VinFast O2O"
 * (tên, ảnh khách hàng thật, không đưa lên bản sao).
 */
export async function ListingPage({ kind }: { kind: "cars" | "scooters" }) {
  const t = await getTranslations(`Listing.${kind}`);
  const c = config[kind];
  // Giá và xe đang bán theo danh mục (admin sửa được); xe admin thêm mới nối vào cuối lưới
  const items = await withCatalog(c.items, (i) => i.slug, {
    type: kind === "cars" ? "car" : "scooter",
    make: (v): CatalogItem => ({
      slug: v.slug,
      name: v.name,
      group: v.group,
      price: v.basePrice,
      image: v.image ?? listingImages.o2oCar,
    }),
  });
  const models = items.map((i) => ({ value: i.slug, label: i.name }));

  return (
    <main>
      <HeroCarousel slides={c.slides} />
      <ListingNav items={NAV} />
      <h1 className="px-4 pt-10 text-center text-2xl font-normal text-ink md:pt-14 md:text-[2rem]">
        {t("title")}
      </h1>

      <section
        id="san-pham"
        aria-labelledby="catalog-title"
        className={cn("py-10 md:py-14", sectionScroll)}
      >
        <div className="mx-auto max-w-[1600px] px-4 md:px-8">
          <h2 id="catalog-title" className="heading-section">
            {t("catalogTitle")}
          </h2>
          <p className="mt-3 mb-8 max-w-[720px] text-lg text-muted">{t("catalogBody")}</p>
          <VehicleCatalog items={items} groups={c.groups} kind={kind} showAll={c.showAll} />
        </div>
      </section>

      <O2OSection id="gioi-thieu" />
      <ListingTools tools={c.tools} />
      <TestDriveSection />
      <ValuesAccordion id="ho-tro" />
      <ProcessSection id="quy-trinh" />
      <LeadForm models={models} background={listingImages.leadBackground} />
    </main>
  );
}
