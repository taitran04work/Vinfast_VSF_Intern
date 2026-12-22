import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { EcosystemSection } from "@/components/home/static-sections";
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
import { rangeNote, type CarDetail, type Localized } from "@/data/car-details";
import { carCatalog, listingImages } from "@/data/listing";
import type { CarSpecs, CatalogVehicle } from "@/lib/catalog/types";
import type { EnergyConfig } from "@/lib/estimate";
import { formatVnd, shortPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ColorConfigurator } from "./color-configurator";
import { FuelComparison, type FuelVariant } from "./fuel-comparison";
import { SectionNav } from "./section-nav";
import { SpecTabs, type SpecTable } from "./spec-tabs";
import { HorizontalTrack } from "@/components/motion/horizontal-track";
import { StickyCta } from "./sticky-cta";

const HERO_ID = "tong-quan";
const SECTION = {
  intro: "gioi-thieu",
  colors: "mau-sac",
  design: "dien-mao",
  exterior: "ngoai-that",
  interior: "noi-that",
  specs: "thong-so",
} as const;

/**
 * Trang chi tiết ô tô /o-to/[slug] (SPEC F-12, T-14). Thứ tự theo trang xe gốc: hero, thanh tab dính,
 * giới thiệu, màu sắc & phiên bản (3D), diện mạo, ngoại thất, nội thất, thông số, hệ sinh thái, câu hỏi
 * thường gặp, form đăng ký tư vấn, thanh CTA dính.
 * Xe có trong data/car-details.ts có đủ các khối; xe khác dựng trang rút gọn từ catalog (hero, màu &
 * phiên bản, thông số cơ bản, câu hỏi chung) để link từ menu và trang chủ không bị 404.
 * Khối so sánh chi phí nhiên liệu (F-13) nằm sau "Màu sắc", có ở mọi xe.
 */
export function CarDetailPage({
  model,
  detail,
  specs,
  energy,
}: {
  model: CatalogVehicle;
  detail?: CarDetail;
  /** Thông số theo phiên bản (car-specs.json), dùng dung lượng pin để tính tiền điện */
  specs?: CarSpecs["models"][string];
  energy: EnergyConfig;
}) {
  const t = useTranslations("CarDetail");
  const tc = useTranslations("Common");
  const tp = useTranslations("Price");
  const locale = useLocale() as AppLocale;
  const l = (s: Localized) => s[locale];

  const short = shortPrice(model.basePrice, locale);
  const priceFrom = tc("priceFrom", { price: tp(short.unit, { value: short.value }) });
  const listing = carCatalog.find((c) => c.slug === model.slug);
  const tagline = detail ? l(detail.tagline) : listing?.description?.[locale];
  const exteriorColors = model.colors.filter((c) => c.type === "exterior");

  const navItems = [
    { id: SECTION.intro, show: true },
    { id: SECTION.colors, show: true },
    { id: SECTION.design, show: !!detail },
    { id: SECTION.exterior, show: !!detail },
    { id: SECTION.interior, show: !!detail },
    { id: SECTION.specs, show: true },
  ]
    .filter((i) => i.show)
    .map((i) => ({ id: i.id, label: t(`nav.${i.id}`) }));

  return (
    <main>
      <Hero model={model} detail={detail} tagline={tagline} priceFrom={priceFrom} />
      <SectionNav label={t("nav.label")} items={navItems} />

      <Section id={SECTION.intro} className="text-center">
        <h2 className="heading-section">
          {detail ? l(detail.intro.title) : t("introFallbackTitle", { name: model.name })}
        </h2>
        <p className="mx-auto mt-3 max-w-[720px] text-lg text-muted">
          {detail ? l(detail.intro.subtitle) : t("introFallbackBody")}
        </p>
        <IntroStats model={model} detail={detail} />
      </Section>

      <Section id={SECTION.colors} className="bg-surface">
        <ColorConfigurator
          slug={model.slug}
          name={model.name}
          title={detail ? l(detail.colorsTitle) : t("colorsTitle")}
          variants={model.variants}
          colors={exteriorColors}
          image={model.image ?? listing?.image ?? ""}
          highlights={detail?.highlights}
          fallbackStats={{
            rangeKm: model.rangeKm,
            rangeStandard: model.rangeStandard,
            seats: model.seats,
          }}
          warranty={detail ? l(detail.warranty) : undefined}
          brochure={detail?.brochure}
        />
      </Section>

      <Section id="chi-phi-nhien-lieu" className={detail ? undefined : "border-b border-line"}>
        <SectionTitle title={t("fuel.title")} subtitle={t("fuel.subtitle", { name: model.name })} />
        <div className="mx-auto mt-8 max-w-[1200px]">
          <FuelComparison
            name={model.name}
            variants={fuelVariants(model, detail, specs)}
            defaultLitres={model.seats >= 7 ? 10 : model.seats <= 4 ? 5.5 : 8}
            energy={energy}
          />
        </div>
      </Section>

      {detail && (
        <>
          <Section id={SECTION.design}>
            <SectionTitle title={l(detail.design.title)} subtitle={l(detail.design.subtitle)} />
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {detail.design.images.map((src, i) => (
                <Photo
                  key={src}
                  src={src}
                  alt={t("designAlt", { name: model.name, index: i + 1 })}
                  className={
                    i === 0 ? "aspect-[16/10] md:col-span-2" : "aspect-[16/10] md:aspect-auto"
                  }
                  sizes={
                    i === 0 ? "(min-width: 768px) 66vw, 100vw" : "(min-width: 768px) 33vw, 100vw"
                  }
                />
              ))}
            </div>
          </Section>

          <Section id={SECTION.exterior} className="bg-surface">
            <SectionTitle title={t(`nav.${SECTION.exterior}`)} />
            {/* Desktop: ghim section, cuộn dọc thì dải ảnh lướt ngang. Mobile: vuốt ngang (scroll-snap) */}
            <HorizontalTrack className="mt-8" label={t("galleryLabel", { name: model.name })}>
              {detail.exterior.gallery.map((src, i) => (
                <li key={src} className="w-[85%] shrink-0 snap-start md:w-[56%]">
                  <Photo
                    src={src}
                    alt={t("exteriorAlt", { name: model.name, index: i + 1 })}
                    className="aspect-[16/9]"
                    sizes="(min-width: 768px) 60vw, 85vw"
                    trackMedia
                  />
                </li>
              ))}
            </HorizontalTrack>
            <ul className="mt-10 grid gap-8 md:grid-cols-3">
              {detail.exterior.features.map((f) => (
                <li key={f.image}>
                  <Photo
                    src={f.image}
                    alt=""
                    className="aspect-[4/3]"
                    sizes="(min-width: 768px) 33vw, 100vw"
                  />
                  <h3 className="mt-4 text-lg font-semibold text-ink">{l(f.title)}</h3>
                  {f.body && <p className="mt-1 text-base text-muted">{l(f.body)}</p>}
                </li>
              ))}
            </ul>
          </Section>

          <Section id={SECTION.interior}>
            <SectionTitle title={l(detail.interior.title)} subtitle={l(detail.interior.subtitle)} />
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {detail.interior.images.map((src, i) => (
                <Photo
                  key={src}
                  src={src}
                  alt={t("interiorAlt", { name: model.name, index: i + 1 })}
                  className={i === 0 ? "col-span-2 aspect-[16/9] md:col-span-4" : "aspect-square"}
                  sizes={i === 0 ? "100vw" : "(min-width: 768px) 25vw, 50vw"}
                />
              ))}
            </div>
            {/* Nội thất 3D: trình xem ở mục Màu sắc có nút chuyển Ngoại thất / Nội thất (T-13) */}
          </Section>
        </>
      )}

      <Section id={SECTION.specs} className={detail ? "bg-surface" : undefined}>
        <SectionTitle title={t(`nav.${SECTION.specs}`)} />
        <div className="mt-8">
          <SpecTabs {...specTables(model, detail, locale, t, tc, tp)} />
        </div>
        <ul className="mt-6 space-y-2 text-sm text-muted">
          {model.rangeStandard && <li>(*) {l(rangeNote(model.rangeStandard))}</li>}
          <li>{t("specsDisclaimer")}</li>
        </ul>
        {detail && (
          <a
            href={detail.brochure}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline" }), "mt-6")}
          >
            {tc("downloadBrochure")}
          </a>
        )}
      </Section>

      <EcosystemSection />

      <Section id="cau-hoi" className="bg-surface">
        <SectionTitle title={t("faqTitle")} />
        <Accordion type="single" collapsible className="mx-auto mt-8 max-w-[960px]">
          {faqItems(model, detail, locale, t).map((f, i) => (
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

      {detail && (
        <section className="relative isolate flex min-h-[420px] items-center justify-center overflow-hidden px-4 py-16 text-center md:min-h-[560px]">
          <Image src={detail.closing} alt="" fill sizes="100vw" className="-z-10 object-cover" />
          <div className="absolute inset-0 -z-10 bg-black/25" />
          <div>
            <p className="text-4xl font-semibold text-white md:text-6xl">{model.name}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={{ pathname: "/dat-coc/o-to", query: { model: model.slug } }}
                className={buttonVariants()}
              >
                {tc("deposit")}
              </Link>
              <Link
                href={{ pathname: "/lai-thu", query: { model: model.slug } }}
                className={buttonVariants({ variant: "light" })}
              >
                {tc("testDrive")}
              </Link>
            </div>
          </div>
        </section>
      )}

      <LeadForm
        models={carCatalog.map((c) => ({ value: c.slug, label: c.name }))}
        background={listingImages.leadBackground}
        defaultModel={carCatalog.some((c) => c.slug === model.slug) ? model.slug : ""}
      />
      <StickyCta
        slug={model.slug}
        name={model.name}
        price={priceFrom}
        heroId={HERO_ID}
        endId={LEAD_FORM_ID}
      />
    </main>
  );
}

function Hero({
  model,
  detail,
  tagline,
  priceFrom,
}: {
  model: CatalogVehicle;
  detail?: CarDetail;
  tagline?: string;
  priceFrom: string;
}) {
  const tc = useTranslations("Common");
  const cta = (
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <Link
        href={{ pathname: "/dat-coc/o-to", query: { model: model.slug } }}
        className={buttonVariants()}
      >
        {tc("deposit")}
      </Link>
      <Link
        href={{ pathname: "/lai-thu", query: { model: model.slug } }}
        className={buttonVariants({ variant: "secondary" })}
      >
        {tc("testDrive")}
      </Link>
    </div>
  );
  const text = (
    <>
      <h1 className="text-4xl font-semibold text-ink md:text-6xl">{model.name}</h1>
      {tagline && <p className="mt-3 text-lg text-body md:text-xl">{tagline}</p>}
      <p className="mt-2 font-medium text-ink">{priceFrom}</p>
      {cta}
    </>
  );

  if (!detail) {
    return (
      <section
        id={HERO_ID}
        className="bg-gradient-to-b from-white to-surface px-4 pt-10 pb-6 text-center md:pt-14"
      >
        {text}
        <HeroVehicle
          slug={model.slug}
          image={model.image}
          alt={model.name}
          sizes="(min-width: 1024px) 960px, 100vw"
          className="mx-auto mt-6 aspect-[4/3] w-full max-w-[960px] sm:aspect-[100/53]"
        />
      </section>
    );
  }

  return (
    <section
      id={HERO_ID}
      className="relative isolate flex min-h-[560px] flex-col items-center overflow-hidden px-4 pt-10 text-center md:min-h-[calc(100svh-var(--spacing-header))] md:pt-16"
    >
      <Image
        src={detail.hero.desktop}
        alt={model.name}
        fill
        priority
        sizes="100vw"
        className={cn("-z-10 object-cover", detail.hero.mobile && "hidden md:block")}
      />
      {detail.hero.mobile && (
        <Image
          src={detail.hero.mobile}
          alt={model.name}
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover md:hidden"
        />
      )}
      {/* Lớp sáng phía trên để chữ đen đọc được trên mọi ảnh nền */}
      <div className="absolute inset-x-0 top-0 -z-10 h-1/2 bg-gradient-to-b from-white/80 to-transparent" />
      {text}
    </section>
  );
}

function IntroStats({ model, detail }: { model: CatalogVehicle; detail?: CarDetail }) {
  const t = useTranslations("CarDetail");
  const locale = useLocale() as AppLocale;
  const first = detail ? detail.highlights[model.variants[0]?.slug ?? ""] : undefined;

  const stats = first
    ? [
        {
          value: String(first.rangeKm),
          unit: t("stats.rangeUnit", { standard: first.rangeStandard }),
          label: t("stats.range"),
        },
        {
          value: String(first.fastChargeMinutes),
          unit: t("stats.minutes"),
          label: t("stats.fastCharge"),
        },
        {
          value: detail!.warranty[locale],
          unit: t("stats.warrantyNote"),
          label: t("stats.warranty"),
        },
      ]
    : [
        { value: String(model.seats), unit: "", label: t("stats.seats") },
        ...(model.rangeKm
          ? [
              {
                value: String(model.rangeKm),
                unit: t("stats.rangeUnit", { standard: model.rangeStandard ?? "" }),
                label: t("stats.range"),
              },
            ]
          : []),
      ];

  return (
    <dl className="mx-auto mt-10 flex max-w-[960px] flex-col items-center gap-8 sm:flex-row sm:items-end sm:justify-center sm:gap-16">
      {stats.map((s) => {
        // Giá trị dài (bảo hành "7 năm hoặc 160.000 km"): chữ nhỏ hơn, ghi chú xuống dòng
        const long = s.value.length > 6;
        return (
          <div key={s.label} className="flex flex-col-reverse items-center gap-1 text-center">
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="text-ink">
              <span
                className={cn(
                  "font-semibold",
                  long ? "text-xl md:text-2xl" : "text-3xl md:text-4xl",
                )}
              >
                {s.value}
              </span>{" "}
              <span className={cn("text-sm text-body", long && "block")}>{s.unit}</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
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
    <section id={id} className={cn("py-12 md:py-20", sectionScroll, className)}>
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">{children}</div>
    </section>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="text-center">
      <h2 className="heading-section">{title}</h2>
      {subtitle && <p className="mx-auto mt-3 max-w-[720px] text-lg text-muted">{subtitle}</p>}
    </div>
  );
}

function Photo({
  src,
  alt,
  className,
  sizes,
  trackMedia,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes: string;
  /** Ảnh trong HorizontalTrack: trôi nhẹ (parallax) khi dải lướt ngang */
  trackMedia?: boolean;
}) {
  return (
    <div className={cn("group/photo relative overflow-hidden rounded-sm bg-line", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        data-track-media={trackMedia ? "" : undefined}
        className="object-cover transition-[scale] duration-700 ease-(--ease-out-soft) group-hover/photo:scale-[1.04] motion-reduce:transition-none"
      />
    </div>
  );
}

/** Mức tiêu thụ điện theo phiên bản: dung lượng pin / quãng đường công bố. Thiếu một trong hai thì null. */
function fuelVariants(
  model: CatalogVehicle,
  detail: CarDetail | undefined,
  specs: CarSpecs["models"][string] | undefined,
): FuelVariant[] {
  return model.variants.map((v) => {
    const battery = specs?.[v.slug]?.battery ?? specs?.all?.battery;
    const range = detail?.highlights[v.slug]?.rangeKm ?? model.rangeKm;
    return {
      slug: v.slug,
      name: v.name,
      kwhPer100: typeof battery === "number" && range ? (battery / range) * 100 : null,
    };
  });
}

type T = ReturnType<typeof useTranslations<"CarDetail">>;
type TC = ReturnType<typeof useTranslations<"Common">>;
type TP = ReturnType<typeof useTranslations<"Price">>;

/** Bảng thông số: xe có dữ liệu thì theo trang gốc, xe khác lấy từ catalog (một cột). */
function specTables(
  model: CatalogVehicle,
  detail: CarDetail | undefined,
  locale: AppLocale,
  t: T,
  tc: TC,
  tp: TP,
): { columns: string[]; tables: SpecTable[] } {
  if (detail) {
    const cols = detail.specColumns;
    return {
      columns: cols.map((c) => c.name),
      tables: detail.specs.map((g) => ({
        key: g.key,
        label: t(`specGroups.${g.key}`),
        rows: g.rows.map((r) => ({
          label: r.label[locale],
          values: cols.map((c) => {
            const v = r.values[c.slug] ?? r.values.all ?? "—";
            return typeof v === "string" ? v : v[locale];
          }),
        })),
      })),
    };
  }

  const price = (n: number) => {
    const s = shortPrice(n, locale);
    return tp(s.unit, { value: s.value });
  };
  const rows = [
    { label: t("stats.seats"), values: [String(model.seats)] },
    ...(model.rangeKm
      ? [
          {
            label: t("stats.range"),
            values: [
              `${model.rangeKm} ${t("stats.rangeUnit", { standard: model.rangeStandard ?? "" })}`,
            ],
          },
        ]
      : []),
    ...model.variants.map((v) => ({
      label: `${tc("listedPrice")} ${model.name} ${v.name}`,
      values: [formatVnd(v.price, locale)],
    })),
    { label: t("deposit"), values: [price(model.depositAmount)] },
  ];
  return {
    columns: [model.name],
    tables: [{ key: "overview", label: t("specGroups.overview"), rows }],
  };
}

/** Câu hỏi thường gặp: xe có dữ liệu thì 5 câu của trang gốc, xe khác 3 câu chung từ catalog. */
function faqItems(model: CatalogVehicle, detail: CarDetail | undefined, locale: AppLocale, t: T) {
  if (detail) return detail.faq.map((f) => ({ q: f.q[locale], a: f.a[locale] }));
  const prices = model.variants
    .map((v) => `${model.name} ${v.name}: ${formatVnd(v.price, locale)}`)
    .join("; ");
  return [
    {
      q: t("faq.price.q", { name: model.name }),
      a: t("faq.price.a", { name: model.name, prices }),
    },
    ...(model.rangeKm
      ? [
          {
            q: t("faq.range.q", { name: model.name }),
            a: t("faq.range.a", {
              name: model.name,
              range: model.rangeKm,
              standard: model.rangeStandard ?? "",
            }),
          },
        ]
      : []),
    { q: t("faq.deposit.q", { name: model.name }), a: t("faq.deposit.a") },
  ];
}
