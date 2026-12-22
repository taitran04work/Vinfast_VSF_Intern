import Image from "next/image";
import {
  ArrowRight,
  BatteryCharging,
  Calculator,
  Disc3,
  Gauge,
  MapPin,
  Package,
  Smartphone,
  Wrench,
  Zap,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { SectionNav } from "@/components/car-detail/section-nav";
import { SpecTabs } from "@/components/car-detail/spec-tabs";
import { StickyCta } from "@/components/car-detail/sticky-cta";
import { sectionScroll } from "@/components/listing/constants";
import { LEAD_FORM_ID, LeadForm } from "@/components/listing/lead-form";
import { HeroVehicle } from "@/components/three/hero-vehicle";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { scooterGroups, type Spec } from "@/data/home";
import { listingImages, scooterCatalog } from "@/data/listing";
import { scooterFeatures, type ScooterFeature } from "@/data/scooter-details";
import type { CatalogVehicle, Province } from "@/lib/catalog/types";
import { formatNumber, formatVnd, shortPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ScooterColorPicker } from "./scooter-color-picker";

const HERO_ID = "tong-quan";
const SECTION = {
  colors: "mau-sac",
  features: "tinh-nang",
  specs: "thong-so",
  services: "tien-ich",
  faq: "cau-hoi",
  related: "mau-xe-khac",
} as const;

type Loc = { vi: string; en: string };

const FEATURE_ICONS: Record<ScooterFeature["icon"], typeof Zap> = {
  motor: Zap,
  battery: BatteryCharging,
  brake: Disc3,
  modes: Gauge,
  trunk: Package,
  screen: Smartphone,
};

/** Chữ riêng của trang xe máy (không thêm key vào messages/*.json) */
const TEXT = {
  kicker: { vi: "Xe máy điện VinFast", en: "VinFast e-scooter" },
  tagline: {
    premium: { vi: "Mạnh mẽ. Thông minh. Đậm chất riêng.", en: "Powerful. Smart. Distinctive." },
    mid: { vi: "Thanh lịch cho mọi hành trình.", en: "Elegant for every ride." },
    basic: { vi: "Gọn nhẹ, tiết kiệm mỗi ngày.", en: "Light, efficient, every day." },
  } as Record<string, Loc>,
  nav: {
    "tinh-nang": { vi: "Tính năng", en: "Features" },
    "tien-ich": { vi: "Sạc & dịch vụ", en: "Charging & service" },
    "cau-hoi": { vi: "Câu hỏi", en: "FAQ" },
    "mau-xe-khac": { vi: "Mẫu xe khác", en: "Other models" },
  } as Record<string, Loc>,
  featuresTitle: { vi: "Tính năng nổi bật", en: "Highlights" },
  servicesTitle: { vi: "Sạc, đổi pin & dịch vụ", en: "Charging, battery swap & service" },
  services: [
    {
      icon: BatteryCharging,
      title: { vi: "Tủ đổi pin", en: "Battery swap" },
      body: { vi: "Đổi pin đầy trong chưa đầy 1 phút.", en: "A full battery in under a minute." },
      href: "/pin-tram-sac/tu-doi-pin-xe-may-dien",
    },
    {
      icon: MapPin,
      title: { vi: "Trạm sạc & showroom", en: "Chargers & showrooms" },
      body: { vi: "Tìm điểm sạc, đại lý gần bạn.", en: "Find chargers and dealers near you." },
      href: "/showroom-tram-sac",
    },
    {
      icon: Wrench,
      title: { vi: "Bảo dưỡng", en: "Maintenance" },
      body: { vi: "Đặt lịch tại xưởng dịch vụ VinFast.", en: "Book at a VinFast service centre." },
      href: "/hau-mai/dich-vu-bao-duong-xe-may",
    },
    {
      icon: Calculator,
      title: { vi: "Chi phí sử dụng", en: "Running cost" },
      body: { vi: "So sánh tiền điện với xe xăng.", en: "Compare charging with petrol." },
      href: "/du-toan/xe-may-dien",
    },
  ],
  relatedTitle: { vi: "Có thể bạn quan tâm", en: "You may also like" },
  ctaTitle: { vi: "Sẵn sàng lăn bánh cùng", en: "Ready to ride the" },
  ctaBody: {
    vi: "Đặt cọc online, nhận xe tại đại lý gần nhất.",
    en: "Reserve online, pick up at your nearest dealer.",
  },
  seats: { vi: "Số chỗ ngồi", en: "Seats" },
  colorCount: { vi: "Màu sắc", en: "Colours" },
  segment: { vi: "Phân khúc", en: "Segment" },
  faq: {
    rangeQ: { vi: "{name} đi được bao xa mỗi lần sạc?", en: "How far does {name} go per charge?" },
    rangeA: {
      vi: "Khoảng {range} km mỗi lần sạc đầy, ở điều kiện tiêu chuẩn. Quãng đường thực tế tuỳ tải trọng, tốc độ và thời tiết.",
      en: "About {range} km per full charge under standard conditions. Real range depends on load, speed and weather.",
    },
    priceQ: { vi: "{name} giá bao nhiêu?", en: "How much is {name}?" },
    priceA: {
      vi: "Giá niêm yết từ {price}, đã gồm VAT. Chi phí đăng ký biển số tuỳ tỉnh/thành.",
      en: "Listed from {price} incl. VAT. Registration fees vary by province.",
    },
    depositQ: { vi: "Đặt cọc {name} online thế nào?", en: "How do I reserve {name} online?" },
    depositA: {
      vi: "Bấm “Đặt cọc ngay”, chọn màu và đại lý nhận xe, thanh toán {deposit}. Tư vấn viên sẽ liên hệ hẹn lịch giao xe.",
      en: "Tap “Reserve now”, pick a colour and dealer, then pay {deposit}. A consultant will call to schedule delivery.",
    },
    chargeQ: { vi: "Sạc {name} ở đâu?", en: "Where can I charge {name}?" },
    chargeA: {
      vi: "Sạc tại nhà bằng ổ điện thông thường, hoặc tại trạm sạc/tủ đổi pin VinFast trên toàn quốc.",
      en: "Charge at home from a regular outlet, or at VinFast chargers and battery-swap stations nationwide.",
    },
  },
} as const;

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

/**
 * Trang chi tiết xe máy điện /xe-may-dien/[slug]: hero, thanh tab dính, chọn màu, thông số, sạc & dịch
 * vụ, câu hỏi thường gặp, mẫu xe khác cùng phân khúc, dải CTA cuối, form tư vấn và thanh CTA dính.
 */
export function ScooterDetailPage({
  model,
  related,
  provinces,
}: {
  model: CatalogVehicle;
  related: CatalogVehicle[];
  provinces: Province[];
}) {
  const t = useTranslations("CarDetail");
  const tc = useTranslations("Common");
  const tp = useTranslations("Price");
  const th = useTranslations("Home");
  const tn = useTranslations("Nav.tabs");
  const locale = useLocale() as AppLocale;
  const l = (s: Loc) => s[locale];

  const price = (n: number) => {
    const s = shortPrice(n, locale);
    return tp(s.unit, { value: s.value });
  };
  const priceFrom = tc("priceFrom", { price: price(model.basePrice) });
  const colors = model.colors.filter((c) => c.type === "exterior");
  const groupLabel = ["premium", "mid", "basic"].includes(model.group)
    ? tn(model.group as "premium" | "mid" | "basic")
    : "";
  const tagline = TEXT.tagline[model.group] ?? TEXT.tagline.basic!;

  // Thông số nổi bật: lấy từ dữ liệu trang chủ (có cờ "khoảng", "2 pin"), không có thì từ catalog
  const stats = keyStats(model);
  const features = scooterFeatures[model.slug] ?? [];
  const statLabel = (s: Spec) => th(`specs.${s.label}`);
  const statUnit = (s: Spec) => (s.unit ? th(`units.${s.unit}`) : "");
  const statValue = (s: Spec) =>
    `${s.approx ? "~" : ""}${s.num !== undefined ? formatNumber(s.num, locale, 1) : (s.text ?? "")}`;

  const navItems = [
    { id: SECTION.colors, label: t(`nav.${SECTION.colors}`) },
    ...(features.length ? [{ id: SECTION.features, label: l(TEXT.nav[SECTION.features]!) }] : []),
    { id: SECTION.specs, label: t(`nav.${SECTION.specs}`) },
    { id: SECTION.services, label: l(TEXT.nav[SECTION.services]!) },
    { id: SECTION.faq, label: l(TEXT.nav[SECTION.faq]!) },
    ...(related.length ? [{ id: SECTION.related, label: l(TEXT.nav[SECTION.related]!) }] : []),
  ];

  const specRows = [
    { label: tc("listedPrice"), values: [formatVnd(model.basePrice, locale)] },
    ...(groupLabel ? [{ label: l(TEXT.segment), values: [groupLabel] }] : []),
    ...stats.map((s) => ({ label: statLabel(s), values: [`${statValue(s)} ${statUnit(s)}`] })),
    { label: l(TEXT.seats), values: [String(model.seats)] },
    { label: l(TEXT.colorCount), values: [colors.map((c) => c.name).join(", ")] },
    ...(model.variants.length > 1
      ? model.variants.map((v) => ({
          label: `${t("variant")} ${v.name}`,
          values: [formatVnd(v.price, locale)],
        }))
      : []),
    { label: t("deposit"), values: [formatVnd(model.depositAmount, locale)] },
  ];

  const range = stats.find((s) => s.label === "rangePerCharge")?.num ?? model.rangeKm;
  const vars = {
    name: model.name,
    range: range ?? "",
    price: formatVnd(model.basePrice, locale),
    deposit: formatVnd(model.depositAmount, locale),
  };
  const faq = [
    { q: TEXT.faq.priceQ, a: TEXT.faq.priceA },
    ...(range ? [{ q: TEXT.faq.rangeQ, a: TEXT.faq.rangeA }] : []),
    { q: TEXT.faq.chargeQ, a: TEXT.faq.chargeA },
    { q: TEXT.faq.depositQ, a: TEXT.faq.depositA },
  ].map((f) => ({ q: fill(l(f.q), vars), a: fill(l(f.a), vars) }));

  const cta = (dark?: boolean) => (
    <div className="flex flex-wrap justify-center gap-3">
      <Link
        href={{ pathname: "/dat-coc/xe-may-dien", query: { model: model.slug } }}
        className={buttonVariants({ variant: dark ? "light" : "primary" })}
      >
        {tc("deposit")}
      </Link>
      <Link
        href={{ pathname: "/lai-thu", query: { model: model.slug } }}
        className={cn(
          buttonVariants({ variant: "secondary" }),
          dark && "border-white/40 bg-transparent text-white hover:border-white",
        )}
      >
        {tc("testDrive")}
      </Link>
    </div>
  );

  return (
    <main>
      {/* Hero */}
      <section
        id={HERO_ID}
        className="relative isolate overflow-hidden bg-gradient-to-b from-white via-surface-2 to-surface px-4 pt-10 pb-12 text-center md:pt-16 md:pb-16"
      >
        <div
          aria-hidden
          className="absolute top-1/2 left-1/2 -z-10 size-[720px] max-w-[140vw] -translate-x-1/2 -translate-y-1/3 rounded-full bg-brand-50 blur-3xl"
        />
        <p className="text-xs font-medium tracking-[0.2em] text-muted uppercase">
          {l(TEXT.kicker)}
          {groupLabel && ` · ${groupLabel}`}
        </p>
        <h1 className="mt-3 text-5xl font-semibold tracking-tight text-ink md:text-7xl">
          {model.name}
        </h1>
        <p className="mt-3 text-lg text-body md:text-xl">{l(tagline)}</p>
        <p className="mt-2 font-medium text-ink">{priceFrom}</p>
        <div className="mt-6">{cta()}</div>

        <HeroVehicle
          slug={model.slug}
          image={model.image}
          alt={t("imageAlt", { name: model.name })}
          sizes="(min-width: 1024px) 880px, 100vw"
          className="mx-auto mt-6 aspect-[4/3] w-full max-w-[880px] sm:aspect-[16/10]"
          imageClassName="drop-shadow-[0_30px_30px_rgba(0,0,0,0.12)]"
        />

        {stats.length > 0 && (
          <dl className="mx-auto mt-4 grid max-w-[880px] grid-cols-3 divide-x divide-line rounded-sm bg-white/70 py-5 backdrop-blur-sm">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse items-center gap-1 px-2">
                <dt className="text-xs text-muted md:text-sm">{statLabel(s)}</dt>
                <dd className="text-ink">
                  <span className="text-2xl font-semibold md:text-4xl">{statValue(s)}</span>{" "}
                  <span className="block text-xs text-body sm:inline md:text-sm">
                    {statUnit(s)}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <SectionNav label={t("nav.label")} items={navItems} />

      <Section id={SECTION.colors}>
        <SectionTitle title={t(`nav.${SECTION.colors}`)} />
        <div className="mt-8 md:mt-12">
          <ScooterColorPicker
            slug={model.slug}
            name={model.name}
            image={model.image ?? ""}
            price={model.basePrice}
            colors={colors}
          />
        </div>
      </Section>

      {features.length > 0 && (
        <Section id={SECTION.features} className="border-t border-line">
          <SectionTitle title={l(TEXT.featuresTitle)} />
          <ul className="mx-auto mt-8 grid max-w-[1200px] gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = FEATURE_ICONS[f.icon];
              return (
                <li key={f.icon} className="border-t border-line-strong pt-5">
                  <Icon aria-hidden className="size-7 text-brand" strokeWidth={1.5} />
                  <h3 className="mt-3 text-lg font-semibold text-ink">{l(f.title)}</h3>
                  <p className="mt-1 text-body">{l(f.body)}</p>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section id={SECTION.specs} className="bg-surface">
        <SectionTitle title={t(`nav.${SECTION.specs}`)} />
        <div className="mx-auto mt-8 max-w-[960px]">
          <SpecTabs
            columns={[model.name]}
            tables={[{ key: "overview", label: t("specGroups.overview"), rows: specRows }]}
          />
          <p className="mt-6 text-sm text-muted">{t("specsDisclaimer")}</p>
        </div>
      </Section>

      <Section id={SECTION.services}>
        <SectionTitle title={l(TEXT.servicesTitle)} />
        <ul className="mx-auto mt-8 grid max-w-[1200px] gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TEXT.services.map(({ icon: Icon, title, body, href }) => (
            <li key={href}>
              <Link
                href={
                  href === "/du-toan/xe-may-dien"
                    ? { pathname: href, query: { model: model.slug } }
                    : href
                }
                className="group flex h-full flex-col rounded-sm border border-line bg-white p-6 transition-colors hover:border-brand"
              >
                <Icon aria-hidden className="size-8 text-brand" strokeWidth={1.5} />
                <span className="mt-4 text-lg font-semibold text-ink">{l(title)}</span>
                <span className="mt-1 text-body">{l(body)}</span>
                <ArrowRight
                  aria-hidden
                  className="mt-4 size-5 text-muted transition-transform group-hover:translate-x-1 group-hover:text-brand"
                />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id={SECTION.faq} className="bg-surface">
        <SectionTitle title={t("faqTitle")} />
        <Accordion type="single" collapsible className="mx-auto mt-8 max-w-[960px]">
          {faq.map((f, i) => (
            <AccordionItem key={i} value={`q${i}`}>
              <AccordionTrigger>{f.q}</AccordionTrigger>
              <AccordionContent>{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="mt-8 text-center text-muted">
          {t("stillQuestions")}{" "}
          <a href={`#${LEAD_FORM_ID}`} className="text-brand hover:underline">
            {t("askConsultant")}
          </a>{" "}
          {t("orHotline")}{" "}
          <a href="tel:1900232389" className="font-semibold text-ink hover:text-brand">
            1900 23 23 89
          </a>
        </p>
      </Section>

      {related.length > 0 && (
        <Section id={SECTION.related}>
          <SectionTitle title={l(TEXT.relatedTitle)} />
          <ul className="mt-8 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:overflow-visible">
            {related.map((r) => (
              <li key={r.slug} className="w-[70%] shrink-0 snap-start sm:w-[45%] md:w-auto">
                <Link
                  href={`/xe-may-dien/${r.slug}`}
                  className="group block h-full rounded-sm bg-surface p-4 transition-shadow hover:shadow-lg"
                >
                  <div className="relative aspect-[4/3]">
                    {r.image && (
                      <Image
                        src={r.image}
                        alt={t("imageAlt", { name: r.name })}
                        fill
                        sizes="(min-width: 768px) 25vw, 70vw"
                        className="object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <p className="mt-3 text-lg font-semibold text-ink">{r.name}</p>
                  <p className="text-sm text-muted">
                    {tc("priceFrom", { price: price(r.basePrice) })}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <section className="bg-navy px-4 py-16 text-center text-white md:py-24">
        <p className="text-3xl font-semibold md:text-5xl">
          {l(TEXT.ctaTitle)} {model.name}
        </p>
        <p className="mt-3 text-white/75">{l(TEXT.ctaBody)}</p>
        <div className="mt-8">{cta(true)}</div>
      </section>

      <LeadForm
        models={scooterCatalog.map((c) => ({ value: c.slug, label: c.name }))}
        background={listingImages.leadBackground}
        defaultModel={scooterCatalog.some((c) => c.slug === model.slug) ? model.slug : ""}
        provinces={provinces}
      />

      <StickyCta
        slug={model.slug}
        name={model.name}
        price={priceFrom}
        heroId={HERO_ID}
        endId={LEAD_FORM_ID}
        depositPath="/dat-coc/xe-may-dien"
      />
    </main>
  );
}

function keyStats(model: CatalogVehicle): Spec[] {
  const home = scooterGroups.flatMap((g) => g.items).find((v) => v.href.endsWith(`/${model.slug}`));
  if (home) return home.specs;
  const s = model.specs ?? {};
  const num = (k: string) => (typeof s[k] === "number" ? (s[k] as number) : undefined);
  const out: Spec[] = [];
  if (num("topSpeed")) out.push({ label: "topSpeed", num: num("topSpeed"), unit: "kmh" });
  const range = num("rangePerCharge") ?? model.rangeKm ?? undefined;
  if (range) out.push({ label: "rangePerCharge", num: range, unit: "kmPerCharge" });
  if (num("maxPower")) out.push({ label: "maxPower", num: num("maxPower"), unit: "watt" });
  else if (num("trunk")) out.push({ label: "trunk", num: num("trunk"), unit: "liter" });
  return out;
}

function Section({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn("py-14 md:py-24", sectionScroll, className)}>
      <div className="mx-auto max-w-[1400px] px-4 md:px-8">{children}</div>
    </section>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <h2 className="text-center heading-section">{title}</h2>;
}
