import type { CSSProperties } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Panel } from "@/components/motion/panel";
import { buttonVariants } from "@/components/ui/button";
import { ecosystemFeatures, ecosystemMap, homeStart, homeTools } from "@/data/home";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** "Hệ sinh thái toàn diện": ba điểm mạnh bên trái, bản đồ phủ sóng lớn bên phải. */
export function EcosystemPanel() {
  const t = useTranslations("Home.ecosystem");
  return (
    <Panel
      name="ecosystem"
      aria-labelledby="ecosystem-panel-title"
      className="justify-center bg-white"
    >
      <div className="mx-auto grid w-full max-w-[1600px] items-center gap-8 px-5 py-12 md:px-10 lg:pr-20 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5 xl:col-span-4">
          <h2 id="ecosystem-panel-title" className="reveal-item heading-section">
            {t("title")}
          </h2>
          <p className="mt-4 reveal-item text-lg text-muted" style={order(1)}>
            {t("body")}
          </p>
          <ul className="mt-8 flex flex-col divide-y divide-line border-y border-line">
            {ecosystemFeatures.map((f, i) => (
              <li key={f.key} className="flex reveal-item gap-5 py-5" style={order(i + 2)}>
                <Image src={f.icon} alt="" width={44} height={44} className="size-11 shrink-0" />
                <div>
                  <h3 className="text-xl font-normal text-ink">{t(`features.${f.key}.title`)}</h3>
                  <p className="mt-1 text-base text-muted">{t(`features.${f.key}.body`)}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link
            href="/showroom-tram-sac"
            className={cn(buttonVariants(), "group mt-8 reveal-item px-7")}
            style={order(5)}
          >
            {t("cta")}
            <ArrowRight
              className="size-4 transition-transform duration-300 group-hover:translate-x-1"
              aria-hidden
            />
          </Link>
        </div>
        <div
          className="relative aspect-[924/820] max-h-[calc(100svh-var(--spacing-header)-6rem)] w-full reveal-item overflow-hidden rounded-lg lg:col-span-7 lg:aspect-auto lg:h-[calc(100svh-var(--spacing-header)-6rem)] xl:col-span-8"
          style={order(2)}
        >
          <Image
            src={ecosystemMap}
            alt={t("mapAlt")}
            fill
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover"
          />
        </div>
      </div>
    </Panel>
  );
}

/** Panel cuối trước footer: lời mời lái thử + các công cụ mua xe, trên ảnh nền toàn màn hình. */
export function StartPanel() {
  const t = useTranslations("Home");
  // Bỏ công cụ chưa có trang
  const tools = homeTools.filter((tool) => tool.key !== "usageCost");
  return (
    <Panel
      name="start"
      theme="dark"
      aria-labelledby="start-title"
      className="isolate justify-center bg-ink text-white"
    >
      <Image
        src={homeStart.image}
        alt=""
        fill
        sizes="100vw"
        loading="lazy"
        className="-z-10 object-cover opacity-55"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(5,8,14,0.9)_0%,rgba(5,8,14,0.55)_55%,rgba(5,8,14,0.35)_100%)]"
      />
      <div className="relative z-0 mx-auto grid w-full max-w-[1600px] gap-10 px-5 py-14 md:px-10 lg:pr-20 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <p className="reveal-item text-sm font-semibold tracking-[0.2em] text-brand-100 uppercase">
            {t("start.eyebrow")}
          </p>
          <h2
            id="start-title"
            className="mt-4 reveal-item text-[clamp(2.5rem,5vw,4.75rem)] leading-[1.02] font-extralight tracking-[-0.035em] text-white"
            style={order(1)}
          >
            {t("start.title")}
          </h2>
          <p className="mt-5 max-w-[520px] reveal-item text-lg text-white/75" style={order(2)}>
            {t("tools.body")}
          </p>
          <div className="mt-9 flex reveal-item flex-wrap gap-3" style={order(3)}>
            <Link href="/lai-thu" className={cn(buttonVariants({ size: "lg" }), "group px-8")}>
              {t("tools.items.testDrive")}
              <ArrowRight
                className="size-5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden
              />
            </Link>
            <Link
              href="/dat-coc/o-to"
              className={cn(buttonVariants({ variant: "light", size: "lg" }), "px-8")}
            >
              {t("start.deposit")}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 lg:col-start-8">
          <h3
            className="reveal-item text-sm font-semibold tracking-[0.2em] text-white/60 uppercase"
            style={order(2)}
          >
            {t("tools.title")}
          </h3>
          <ul className="mt-4 border-t border-white/15">
            {tools.map((tool, i) => (
              <li
                key={tool.key}
                className="reveal-item border-b border-white/15"
                style={order(i + 3)}
              >
                <Link
                  href={tool.href}
                  className="group flex items-center gap-5 py-5 transition-colors hover:text-white"
                >
                  <span className="w-8 text-sm text-white/45 tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 text-xl font-light text-white/90 transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:translate-x-2 md:text-2xl">
                    {t(`tools.items.${tool.key}`)}
                  </span>
                  <span className="inline-flex size-10 items-center justify-center rounded-full border border-white/25 transition-colors duration-300 group-hover:border-brand group-hover:bg-brand">
                    <ArrowUpRight
                      className="size-4 transition-transform duration-300 group-hover:rotate-45"
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}
