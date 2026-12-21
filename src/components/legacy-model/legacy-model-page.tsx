import Image from "next/image";
import { CalendarCheck, MapPin, ShieldCheck, Wrench } from "lucide-react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { buttonVariants } from "@/components/ui/button";
import type { LegacyModel } from "@/data/legacy-models";
import { cn } from "@/lib/utils";

const TEXT = {
  badge: { vi: "Đã ngừng sản xuất", en: "Discontinued" },
  specs: { vi: "Thông số chính", en: "Key specifications" },
  noteTitle: {
    vi: "Mẫu xe đã ngừng sản xuất – vẫn được bảo hành, bảo dưỡng",
    en: "Discontinued model – still covered for warranty and service",
  },
  noteBody: {
    vi: "Hệ thống xưởng dịch vụ VinFast tiếp tục chăm sóc xe, cung cấp phụ tùng chính hãng.",
    en: "VinFast service centres continue to care for your vehicle with genuine parts.",
  },
  service: { vi: "Dịch vụ bảo dưỡng", en: "Maintenance service" },
  booking: { vi: "Đặt lịch dịch vụ", en: "Book a service" },
  showroom: { vi: "Tìm xưởng dịch vụ", en: "Find a service centre" },
  explore: { vi: "Khám phá xe điện VinFast", en: "Explore VinFast EVs" },
} as const;

/**
 * Trang giới thiệu mẫu xe đã ngừng bán (/o-to/fadil, /lux-a, /lux-sa, /president, /ebus): ảnh, thông
 * số chính và lối tắt tới dịch vụ hậu mãi. Không có giá/đặt cọc vì xe không còn bán.
 */
export function LegacyModelPage({ model }: { model: LegacyModel }) {
  const locale = useLocale() as AppLocale;
  const l = (s: { vi: string; en: string }) => s[locale];

  const actions = [
    { icon: Wrench, label: l(TEXT.service), href: model.service },
    { icon: CalendarCheck, label: l(TEXT.booking), href: "/dat-lich-dich-vu" },
    { icon: MapPin, label: l(TEXT.showroom), href: "/showroom-tram-sac" },
  ];

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-white to-surface px-4 pt-10 pb-12 text-center md:pt-16">
        <span className="inline-flex items-center rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-muted">
          {l(TEXT.badge)} · {model.years}
        </span>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink md:text-6xl">
          {model.name}
        </h1>
        <p className="mt-2 text-lg text-body">{l(model.segment)}</p>
        <p className="mx-auto mt-3 max-w-[640px] text-muted">{l(model.description)}</p>
        <div className="relative mx-auto mt-6 aspect-[16/9] w-full max-w-[900px]">
          <Image
            src={model.image}
            alt={model.name}
            fill
            priority
            sizes="(min-width: 1024px) 900px, 100vw"
            className="object-contain drop-shadow-[0_30px_30px_rgba(0,0,0,0.12)]"
          />
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="mx-auto max-w-[1100px] px-4 md:px-8">
          <h2 className="text-center heading-section">{l(TEXT.specs)}</h2>
          <dl className="mt-8 flex flex-wrap justify-center gap-3">
            {model.specs.map((s) => (
              <div
                key={l(s.label)}
                className="w-[calc(50%-0.375rem)] rounded-sm border border-line bg-white p-5 md:w-[calc(33.333%-0.5rem)] md:p-6"
              >
                <dt className="text-sm text-muted">{l(s.label)}</dt>
                <dd className="mt-1 text-base font-semibold text-ink md:text-xl">
                  {typeof s.value === "string" ? s.value : l(s.value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-surface py-14 md:py-20">
        <div className="mx-auto max-w-[1100px] px-4 text-center md:px-8">
          <ShieldCheck aria-hidden className="mx-auto size-10 text-brand" strokeWidth={1.5} />
          <h2 className="mt-4 text-2xl font-semibold text-ink md:text-3xl">{l(TEXT.noteTitle)}</h2>
          <p className="mx-auto mt-2 max-w-[640px] text-body">{l(TEXT.noteBody)}</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            {actions.map(({ icon: Icon, label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex h-full items-center justify-center gap-3 rounded-sm border border-line bg-white px-4 py-5 font-medium text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  <Icon aria-hidden className="size-5" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/o-to" className={cn(buttonVariants({ variant: "link" }), "mt-8")}>
            {l(TEXT.explore)} →
          </Link>
        </div>
      </section>
    </main>
  );
}
