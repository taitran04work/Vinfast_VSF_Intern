import { useTranslations } from "next-intl";
import { InternBannerClose } from "./intern-banner-close";

export const INTERN_BANNER_KEY = "intern-banner-dismissed";

/**
 * Banner thực tập (SPEC F-06): luôn hiện ở đầu trang, đóng được, hiện lại ở phiên trình duyệt mới
 * (lưu trong sessionStorage).
 *
 * Script nhỏ chạy trước khi banner được vẽ: nếu đã đóng trong phiên này thì ẩn ngay bằng CSS,
 * tránh cảnh banner hiện ra rồi biến mất làm trang nhảy (ui-ux: content jumping).
 * Banner không dính theo khi cuộn để không chiếm thêm chiều cao màn hình; header vẫn dính.
 */
export function InternBanner() {
  const t = useTranslations("InternBanner");
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(sessionStorage.getItem("${INTERN_BANNER_KEY}")==="1")document.documentElement.dataset.internBanner="hidden"}catch(e){}`,
        }}
      />
      <div
        role="region"
        aria-label={t("label")}
        data-intern-banner-root
        className="relative bg-navy px-12 py-2 text-center text-[13px] leading-5 text-white"
      >
        <p>{t("text")}</p>
        <InternBannerClose storageKey={INTERN_BANNER_KEY} label={t("close")} />
      </div>
    </>
  );
}
