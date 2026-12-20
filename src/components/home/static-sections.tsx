import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { ecosystemFeatures, ecosystemMap } from "@/data/home";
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
