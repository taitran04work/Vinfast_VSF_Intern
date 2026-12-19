import { useFormatter, useLocale, useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { shortPrice } from "@/lib/format";
import type { AppLocale } from "@/i18n/routing";

// Trang tạm. Trang chủ thật được làm ở T-07 (SPEC F-10).
export default function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale as AppLocale);

  const t = useTranslations();
  const format = useFormatter();
  const current = useLocale();

  const price = 1_079_000_000;
  const short = shortPrice(price, current);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <LocaleSwitcher />
      <h1 className="heading-section">{t("Home.placeholderTitle")}</h1>
      <p className="text-muted">{t("Home.placeholderBody")}</p>
      <dl className="mt-4 grid gap-1 text-sm">
        <div>
          <dt className="inline text-muted">{t("Common.listedPrice")}: </dt>
          <dd className="inline font-semibold">{format.number(price, "currency")}</dd>
        </div>
        <div>
          <dd className="inline font-semibold">
            {t("Common.priceFrom", { price: t(`Price.${short.unit}`, { value: short.value }) })}
          </dd>
        </div>
      </dl>
      <p className="mt-6 text-xs text-subtle">{t("InternBanner.text")}</p>
    </main>
  );
}
