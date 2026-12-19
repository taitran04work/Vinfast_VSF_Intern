import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";
import { formats } from "./formats";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    // vi hiển thị ký hiệu "₫", en hiển thị mã "VND" (NF-04)
    formats: {
      ...formats,
      number: {
        ...formats.number,
        currency: {
          ...formats.number.currency,
          currencyDisplay: locale === "vi" ? "symbol" : "code",
        },
      },
    },
    timeZone: "Asia/Ho_Chi_Minh",
  };
});
