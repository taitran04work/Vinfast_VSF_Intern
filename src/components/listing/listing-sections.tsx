import Image from "next/image";
import { useTranslations } from "next-intl";
import { CircleCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { listingImages } from "@/data/listing";
import { cn } from "@/lib/utils";
import { sectionScroll } from "./constants";

const STATS = ["customers", "products", "online", "delivery"] as const;

/** "VinFast O2O": 4 con số + VF 9 nhìn từ trên trong các vòng tròn. */
export function O2OSection({ id }: { id: string }) {
  const t = useTranslations("Listing.o2o");
  return (
    <section
      id={id}
      aria-labelledby="o2o-title"
      className={cn("relative isolate overflow-hidden py-14 md:py-20", sectionScroll)}
    >
      <Image
        src={listingImages.o2oBackground}
        alt=""
        fill
        sizes="100vw"
        className="-z-10 object-cover"
      />
      <div
        className="absolute inset-x-0 top-0 -z-10 h-1/4 bg-linear-to-b from-white to-transparent"
        aria-hidden
      />
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        <p
          className="text-center text-4xl font-black tracking-tight text-brand italic md:text-6xl"
          aria-hidden
        >
          VINFAST O2O
        </p>
        <h2 id="o2o-title" className="mt-3 text-center text-lg text-ink md:text-xl">
          {t("title")}
        </h2>
        <div className="mt-10 grid items-center gap-10 lg:grid-cols-2">
          <div>
            <ul className="flex flex-col gap-4">
              {STATS.map((k) => (
                <li key={k} className="rounded-lg bg-white px-6 py-5 shadow-xs md:px-10">
                  <p className="text-2xl text-brand md:text-[2rem]">{t(`stats.${k}.value`)}</p>
                  <p className="mt-1 text-base text-ink md:text-lg">{t(`stats.${k}.label`)}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-body">{t("note")}</p>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[480px]" aria-hidden>
            <div className="absolute inset-0 rounded-full border border-white/80" />
            <div className="absolute inset-[18%] rounded-full border border-white/80" />
            <div className="absolute inset-[10%]">
              <Image
                src={listingImages.o2oCar}
                alt=""
                fill
                sizes="400px"
                className="object-contain"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

type ToolKey = "compare" | "rollingCost" | "installment" | "usageCost" | "testDrive";
export type ListingTool = { key: ToolKey; href: string; icon: string };

/** "Mua xe dễ dàng hơn": tiêu đề bên trái, các thẻ công cụ bên phải. */
export function ListingTools({ tools }: { tools: ListingTool[] }) {
  const t = useTranslations("Listing.tools");
  return (
    <section aria-labelledby="listing-tools-title" className="py-14 md:py-20">
      <div className="mx-auto grid max-w-[1600px] items-center gap-8 px-4 md:px-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 id="listing-tools-title" className="heading-section">
            {t("title")}
          </h2>
          <p className="mt-4 max-w-[520px] text-lg text-muted">{t("body")}</p>
        </div>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-7">
          {tools.map((tool) => (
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

const POINTS = ["free", "flexible", "nationwide"] as const;

/** "Lái thử tại nhà". */
export function TestDriveSection() {
  const t = useTranslations("Listing.testDrive");
  return (
    <section aria-labelledby="test-drive-title" className="bg-surface py-14 md:py-20">
      <div className="mx-auto grid max-w-[1600px] items-center gap-10 px-4 md:px-8 lg:grid-cols-2">
        <div>
          <h2 id="test-drive-title" className="max-w-[620px] heading-section">
            {t("title")}
          </h2>
          <ul className="mt-8 flex flex-col gap-5">
            {POINTS.map((p) => (
              <li key={p} className="flex items-center gap-3 text-base text-ink">
                <CircleCheck className="size-5 shrink-0 fill-brand text-white" aria-hidden />
                {t(`points.${p}`)}
              </li>
            ))}
          </ul>
          <Link href="/lai-thu" className={cn(buttonVariants(), "mt-8")}>
            {t("cta")}
          </Link>
        </div>
        <div className="relative aspect-[16/10] overflow-hidden rounded-[40%/50%]">
          <Image
            src={listingImages.testDrive}
            alt={t("imageAlt")}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}

/** "Quy trình mua xe trực tuyến": 2 thẻ trả thẳng / trả góp trên nền ảnh, xe VF 8 phía dưới. */
export function ProcessSection({ id }: { id: string }) {
  const t = useTranslations("Listing.process");
  const cards = [
    { key: "pay", href: "/dat-coc/o-to" },
    { key: "loan", href: "/du-toan/tra-gop" },
  ] as const;
  return (
    <section
      id={id}
      aria-labelledby="process-title"
      className={cn(
        "overflow-hidden bg-linear-to-b from-white to-brand-50 pt-14 md:pt-20",
        sectionScroll,
      )}
    >
      <div className="mx-auto max-w-[1100px] px-4 md:px-8">
        <h2 id="process-title" className="text-center heading-section">
          {t("title")}
        </h2>
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {cards.map((c) => (
            <li
              key={c.key}
              className="rounded-lg bg-white/80 p-8 text-center shadow-xs backdrop-blur-sm"
            >
              <h3 className="text-2xl font-normal text-ink">{t(`${c.key}.title`)}</h3>
              <p className="mx-auto mt-3 max-w-[380px] text-sm text-muted">{t(`${c.key}.body`)}</p>
              <Link href={c.href} className={cn(buttonVariants({ size: "sm" }), "mt-6 h-11 px-6")}>
                {t("cta")}
                <span className="sr-only"> {t(`${c.key}.title`)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="relative mx-auto mt-4 aspect-[2/1] max-w-[760px]">
          <Image
            src={listingImages.processCar}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 760px"
            className="object-contain object-bottom"
          />
        </div>
      </div>
    </section>
  );
}
