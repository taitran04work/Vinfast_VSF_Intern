"use client";

import { useEffect } from "react";

/** Mở mục <details> có id tương ứng rồi cuộn tới; trả về false nếu id không phải mục thu gọn */
function openCollapse(id: string | null) {
  if (!id) return false;
  const el = document.getElementById(id);
  if (!(el instanceof HTMLDetailsElement)) return false;
  el.open = true;
  // Chờ một khung hình để nội dung vừa mở có chiều cao trước khi cuộn
  requestAnimationFrame(() => {
    el.scrollIntoView({ block: "start" });
    el.querySelector("summary")?.focus({ preventScroll: true });
  });
  return true;
}

/**
 * Mở mục <details> theo #id hoặc ?collapseId=id (link từ footer, vd. /dieu-khoan#dat-coc).
 * - Lúc tải trang: đọc hash / collapseId.
 * - Link nội bộ (next/link) đổi URL bằng pushState nên không có "hashchange": bắt click vào link
 *   trỏ tới chính trang này.
 */
export function HashOpener() {
  useEffect(() => {
    openCollapse(
      decodeURIComponent(window.location.hash.slice(1)) ||
        new URLSearchParams(window.location.search).get("collapseId"),
    );

    const onHashChange = () => openCollapse(decodeURIComponent(window.location.hash.slice(1)));
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href*='#']");
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href);
      if (url.pathname !== window.location.pathname) return;
      openCollapse(decodeURIComponent(url.hash.slice(1)));
    };

    window.addEventListener("hashchange", onHashChange);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
