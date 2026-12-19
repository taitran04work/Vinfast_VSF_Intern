"use client";

import { X } from "lucide-react";

/** Nút đóng banner: ghi nhớ trong phiên, rồi chuyển focus sang link logo ở header (phần tử kế tiếp). */
export function InternBannerClose({ storageKey, label }: { storageKey: string; label: string }) {
  function dismiss() {
    try {
      sessionStorage.setItem(storageKey, "1");
    } catch {
      // Trình duyệt chặn storage (chế độ riêng tư): vẫn ẩn cho lần xem này
    }
    document.documentElement.dataset.internBanner = "hidden";
    document.querySelector<HTMLElement>("header a")?.focus();
  }

  return (
    <button
      type="button"
      onClick={dismiss}
      aria-label={label}
      className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-xs text-white/80 transition-colors hover:bg-white/10 hover:text-white"
    >
      <X className="size-4" aria-hidden />
    </button>
  );
}
