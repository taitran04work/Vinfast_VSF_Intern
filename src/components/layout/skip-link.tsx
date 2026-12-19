import { useTranslations } from "next-intl";

export const MAIN_CONTENT_ID = "main-content";

/** Link ẩn, hiện khi bấm Tab đầu tiên: nhảy qua header tới nội dung (ui-ux: skip-links). */
export function SkipLink() {
  const t = useTranslations("Nav");
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-brand focus:px-4 focus:py-2 focus:text-white"
    >
      {t("skipToContent")}
    </a>
  );
}
