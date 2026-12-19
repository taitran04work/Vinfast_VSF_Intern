import type { Formats } from "next-intl";

/**
 * Định dạng dùng chung, gọi qua tên:
 *   format.number(price, "currency")    vi: 1.079.000.000 ₫   en: VND 1,079,000,000
 *   (currencyDisplay được chỉnh theo ngôn ngữ trong request.ts)
 *   format.dateTime(date, "short")      vi: 21/12/2026        en: 12/21/2026
 */
export const formats = {
  number: {
    currency: {
      style: "currency",
      currency: "VND",
      currencyDisplay: "code",
      maximumFractionDigits: 0,
    },
    percent: { style: "percent", maximumFractionDigits: 2 },
  },
  dateTime: {
    short: { day: "2-digit", month: "2-digit", year: "numeric" },
    long: { day: "numeric", month: "long", year: "numeric" },
    time: { hour: "2-digit", minute: "2-digit" },
  },
} satisfies Formats;
