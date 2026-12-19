/**
 * Hàm định dạng thuần (không phụ thuộc React), dùng được cả server, client, và trong tính toán.
 * Trong component nên ưu tiên useFormatter()/getFormatter() của next-intl với format "currency".
 */

const MILLION = 1_000_000;
const BILLION = 1_000_000_000;

type Locale = "vi" | "en";
const intlLocale: Record<Locale, string> = { vi: "vi-VN", en: "en-US" };

/** vi: "1.079.000.000 ₫" · en: "VND 1,079,000,000" */
export function formatVnd(amount: number, locale: Locale = "vi"): string {
  return new Intl.NumberFormat(intlLocale[locale], {
    style: "currency",
    currency: "VND",
    currencyDisplay: locale === "vi" ? "symbol" : "code",
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/\u00a0/g, " ");
}

/** Số thuần có phân cách nghìn. vi: "1.079.000.000" · en: "1,079,000,000" */
export function formatNumber(value: number, locale: Locale = "vi", fractionDigits = 0): string {
  return new Intl.NumberFormat(intlLocale[locale], {
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

/**
 * Giá rút gọn như site gốc ("Giá từ 898 triệu đồng").
 * Trả về key + giá trị để ghép với message "Price.million" / "Price.billion":
 *   898_000_000   -> { unit: "million", value: "898" }
 *   1_079_000_000 -> { unit: "billion", value: "1,079" (vi) | "1.079" (en) }
 */
export function shortPrice(
  amount: number,
  locale: Locale = "vi",
): { unit: "million" | "billion"; value: string } {
  if (amount >= BILLION) {
    return { unit: "billion", value: formatNumber(amount / BILLION, locale, 3) };
  }
  return { unit: "million", value: formatNumber(amount / MILLION, locale, 1) };
}
