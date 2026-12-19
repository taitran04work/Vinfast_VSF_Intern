import Image from "next/image";
import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import {
  accessories,
  accessoriesPromo,
  ecosystemFeatures,
  ecosystemMap,
  homeTools,
} from "@/data/home";
import { cn } from "@/lib/utils";

/** "Hệ sinh thái toàn diện" (SPEC F-10 mục 6, F-05): 3 điểm mạnh + bản đồ phủ sóng. */
export function EcosystemSection() {
  const t = useTranslations("Home.ecosystem");
  return (
    <section aria-labelledby="ecosystem-title" className="py-14 md:py-20">
      <div className="mx-auto grid max-w-[1600px] items-center gap-10 px-4 md:px-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="ecosystem-title" className="heading-section">
            {t("title")}
          </h2>
          <p className="mt-4 text-lg text-muted">{t("body")}</p>
          <ul className="mt-10 flex flex-col gap-10">
            {ecosystemFeatures.map((f) => (
              <li key={f.key}>
                <h3 className="flex items-center gap-4 text-2xl font-normal text-ink md:text-[1.75rem]">
                  {/* Icon gốc đã là hình tròn xanh có biểu tượng trắng */}
                  <Image src={f.icon} alt="" width={48} height={48} className="size-12 shrink-0" />
                  {t(`features.${f.key}.title`)}
                </h3>
                <p className="mt-3 text-base text-muted">{t(`features.${f.key}.body`)}</p>
              </li>
            ))}
          </ul>
          <Link href="/showroom-tram-sac" className={cn(buttonVariants(), "mt-10")}>
            {t("cta")}
          </Link>
        </div>
        <div className="relative aspect-[924/820] overflow-hidden rounded-lg lg:col-span-8">
          <Image
            src={ecosystemMap}
            alt={t("mapAlt")}
            fill
            sizes="(max-width: 1024px) 100vw, 66vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}

/** "Mua xe dễ dàng hơn" (SPEC F-10 mục 7): 5 công cụ. */
export function ToolsSection() {
  const t = useTranslations("Home.tools");
  return (
    <section aria-labelledby="tools-title" className="py-14 md:py-20">
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        <div className="text-center">
          <h2 id="tools-title" className="heading-section">
            {t("title")}
          </h2>
          <p className="mt-4 text-lg text-muted">{t("body")}</p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-6">
          {homeTools.map((tool) => (
            <li key={tool.key}>
              <Link
                href={tool.href}
                className="group flex h-full min-h-48 flex-col items-center justify-center gap-5 rounded-sm bg-surface p-6 text-center text-base text-ink transition-colors hover:bg-brand-50"
              >
                <Image
                  src={tool.icon}
                  alt=""
                  width={48}
                  height={48}
                  className="size-12 object-contain transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none"
                />
                {t(`items.${tool.key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** "Nâng tầm phong cách" (SPEC F-10 mục 8): 4 phụ kiện + ảnh quảng bá VF eStore. */
export function AccessoriesSection() {
  const t = useTranslations("Home.accessories");
  return (
    <section aria-labelledby="accessories-title" className="pt-14 pb-20 md:pt-20 md:pb-28">
      <div className="mx-auto grid max-w-[1600px] gap-6 px-4 md:px-8 lg:grid-cols-2">
        <div>
          <h2 id="accessories-title" className="heading-section">
            {t("title")}
          </h2>
          <p className="mt-4 max-w-[640px] text-lg text-muted">{t("body")}</p>
          <ul className="mt-8 grid grid-cols-2 gap-4 lg:gap-6">
            {accessories.map((a) => (
              <li key={a.key}>
                <Link href="/phu-kien" className="group block">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-surface">
                    <Image
                      src={a.image}
                      alt=""
                      fill
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="object-contain p-4 transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </div>
                  <h3 className="mt-4 text-lg text-ink group-hover:text-brand md:text-xl">
                    {t(`items.${a.key}`)}
                  </h3>
                  <span className="mt-1 inline-flex items-center gap-1 text-sm text-muted group-hover:text-brand">
                    {t("more")}
                    <ChevronRight className="size-4" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative aspect-[853/690] overflow-hidden rounded-lg lg:mt-[7.5rem] lg:self-start">
          <Image
            src={accessoriesPromo}
            alt={t("promoAlt")}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <Link
            href="/phu-kien"
            className={cn(
              buttonVariants({ variant: "light" }),
              "absolute bottom-6 left-1/2 -translate-x-1/2 px-8",
            )}
          >
            {t("explore")}
          </Link>
        </div>
      </div>
    </section>
  );
}
