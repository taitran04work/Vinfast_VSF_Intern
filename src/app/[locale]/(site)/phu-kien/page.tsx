import type { Metadata } from "next";
import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { BadgeCheck, Store, Truck } from "lucide-react";
import { AccessoryCatalog, EstoreButton } from "@/components/accessories/accessory-catalog";
import type { AppLocale } from "@/i18n/routing";

const COPY = {
  title: { vi: "Phụ kiện xe", en: "Vehicle accessories" },
  lead: {
    vi: "Phụ kiện chính hãng cho ô tô, xe máy điện và phong cách sống VinFast.",
    en: "Genuine accessories for VinFast cars, e-scooters and lifestyle.",
  },
  shop: { vi: "Mua tại VF eStore", en: "Shop on VF eStore" },
  ctaTitle: { vi: "Mua sắm trên VF eStore", en: "Shop on VF eStore" },
  ctaBody: {
    vi: "Đặt hàng trực tuyến, giao tận nơi hoặc nhận tại showroom.",
    en: "Order online, get home delivery or pick up at a showroom.",
  },
} as const;

const PERKS = [
  { icon: BadgeCheck, vi: "Chính hãng 100%", en: "100% genuine" },
  { icon: Truck, vi: "Giao hàng toàn quốc", en: "Nationwide delivery" },
  { icon: Store, vi: "Lắp đặt tại showroom", en: "Fitting at showrooms" },
];

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/phu-kien">): Promise<Metadata> {
  const l = (await params).locale as AppLocale;
  return { title: COPY.title[l], description: COPY.lead[l] };
}

export default async function Page({ params }: PageProps<"/[locale]/phu-kien">) {
  const locale = (await params).locale as AppLocale;
  setRequestLocale(locale);

  return (
    <main className="flex-1 bg-white">
      <section className="relative isolate overflow-hidden bg-surface-2">
        <Image
          src="/images/vinfast/o2o-bg.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="mx-auto grid w-full max-w-7xl items-center gap-6 px-4 py-12 md:grid-cols-2 md:py-16">
          <div>
            <h1 className="text-4xl leading-tight font-light text-ink md:text-6xl">
              {COPY.title[locale]}
            </h1>
            <p className="mt-4 max-w-md text-lg text-body">{COPY.lead[locale]}</p>
            <EstoreButton label={COPY.shop[locale]} className="mt-8" />
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[14rem] md:max-w-sm">
            <Image
              src="/images/vinfast/hinh-anh-bo-sac-treo-tuong.webp"
              alt=""
              fill
              priority
              sizes="(max-width: 768px) 80vw, 384px"
              className="object-contain drop-shadow-xl"
            />
          </div>
        </div>
      </section>

      <section className="border-b border-line">
        <ul className="mx-auto grid w-full max-w-7xl grid-cols-3 gap-2 px-4 py-5 text-center sm:gap-4">
          {PERKS.map(({ icon: Icon, ...p }) => (
            <li
              key={p.vi}
              className="flex flex-col items-center gap-2 text-xs text-body sm:flex-row sm:justify-center sm:text-sm"
            >
              <Icon className="size-5 shrink-0 text-brand" aria-hidden />
              {p[locale]}
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-10 md:py-14">
        <AccessoryCatalog />
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-lg bg-brand px-6 py-10 text-white md:flex-row md:items-center md:px-12">
          <div>
            <h2 className="text-2xl font-light text-white md:text-3xl">{COPY.ctaTitle[locale]}</h2>
            <p className="mt-2 text-white/80">{COPY.ctaBody[locale]}</p>
          </div>
          <EstoreButton
            label={COPY.shop[locale]}
            className="bg-white text-brand hover:bg-white/90 active:bg-white/80"
          />
        </div>
      </section>
    </main>
  );
}
