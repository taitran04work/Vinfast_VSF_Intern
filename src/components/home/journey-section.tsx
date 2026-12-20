import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { HorizontalTrack } from "@/components/motion/horizontal-track";
import { journeySteps } from "@/data/home";

/**
 * "Hành trình cùng VinFast": các bước sở hữu xe trên một dải thẻ ảnh lớn.
 * Desktop: section được ghim, cuộn dọc thì dải thẻ lướt ngang (HorizontalTrack).
 * Mobile: vuốt ngang, mỗi thẻ dừng đúng khung.
 * Trang chủ: một panel toàn màn hình; cuộn theo panel đi qua từng thẻ (components/motion/panel-pager.tsx).
 */
export function JourneySection() {
  const t = useTranslations("Home.journey");

  return (
    <section
      aria-labelledby="journey-title"
      data-panel="journey"
      data-panel-theme="dark"
      className="flex min-h-panel flex-col justify-center overflow-hidden bg-ink py-12 text-white md:py-10"
    >
      <div className="mx-auto w-full max-w-[1600px] px-4 md:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[760px]">
            <p className="text-sm font-semibold tracking-[0.2em] text-brand-100 uppercase">
              {t("eyebrow")}
            </p>
            <h2 id="journey-title" className="mt-3 heading-section text-white">
              {t("title")}
            </h2>
          </div>
          <p className="max-w-[460px] text-base text-white/70 md:text-lg">{t("body")}</p>
        </div>

        <HorizontalTrack className="mt-8 md:mt-10" label={t("title")}>
          {journeySteps.map((step, i) => (
            <li
              key={step.key}
              className="w-[82%] shrink-0 snap-start sm:w-[58%] md:w-[38%] lg:w-[min(30%,calc((100svh-var(--spacing-header)-17rem)*0.8))]"
            >
              <Link
                href={step.href}
                className="group block overflow-hidden rounded-lg bg-white/5 outline-offset-4"
              >
                <div className="relative aspect-[4/5] overflow-hidden">
                  <Image
                    src={step.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 30vw, (min-width: 768px) 38vw, 82vw"
                    data-track-media
                    className="object-cover transition-[scale] duration-700 ease-(--ease-out-soft) group-hover:scale-[1.05]"
                  />
                  <div
                    aria-hidden
                    className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent"
                  />
                  <span
                    aria-hidden
                    className="absolute top-5 left-5 text-5xl font-extralight text-white/90 tabular-nums md:text-6xl"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-5 md:p-7">
                    <h3 className="text-xl font-medium text-white md:text-2xl">
                      {t(`steps.${step.key}.title`)}
                    </h3>
                    <p className="mt-2 text-sm text-white/75 md:text-base">
                      {t(`steps.${step.key}.body`)}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                      {t("more")}
                      <ArrowUpRight
                        className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden
                      />
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </HorizontalTrack>
      </div>
    </section>
  );
}
