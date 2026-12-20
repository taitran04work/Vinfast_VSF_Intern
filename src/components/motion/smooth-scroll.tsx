"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import Lenis, { type VirtualScrollData } from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "@/i18n/navigation";

gsap.registerPlugin(ScrollTrigger);

const LenisContext = createContext<Lenis | null>(null);

/**
 * Bộ chặn lăn chuột của trang đang mở (vd. cuộn theo panel ở trang chủ). Trả false: tự xử lý sự kiện,
 * Lenis bỏ qua. Biến của module, không phải state: đọc mỗi lần lăn, không cần render lại.
 */
let wheelInterceptor: ((data: VirtualScrollData) => boolean) | null = null;
export function setWheelInterceptor(fn: ((data: VirtualScrollData) => boolean) | null) {
  wheelInterceptor = fn;
}

/** Lenis của trang (null khi người dùng bật giảm chuyển động hoặc chưa khởi tạo). */
export function useLenis() {
  return useContext(LenisContext);
}

/**
 * Cuộn mượt toàn site bằng Lenis, chạy chung nhịp với GSAP để ScrollTrigger (ghim, cuộn ngang,
 * hiện dần) cập nhật đúng từng khung hình.
 *
 * - Người bật "giảm chuyển động": giữ cuộn gốc của trình duyệt.
 * - Vùng tự cuộn bên trong (menu, drawer, dialog, bản đồ, bảng rộng) cuộn bình thường:
 *   bỏ qua khi phần tử nằm trong `[data-lenis-prevent]`, dialog, bản đồ, hoặc vùng có thanh cuộn riêng.
 * - Khi Radix khoá cuộn trang (mở dialog/drawer, `data-scroll-locked` trên body) thì tạm dừng Lenis.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const instance = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      // Cảm ứng giữ quán tính gốc của điện thoại (mượt và quen tay hơn)
      syncTouch: false,
      // Link #neo cuộn mượt; Lenis tự tính scroll-padding (header) và scroll-margin của section
      anchors: true,
      // Vùng có thanh cuộn riêng (bảng rộng, danh sách dài) cuộn chính nó trước
      allowNestedScroll: true,
      virtualScroll: (data) => wheelInterceptor?.(data) ?? true,
      prevent: (node) =>
        !!node.closest(
          "[data-lenis-prevent],[role=dialog],[role=menu],[role=listbox],.leaflet-container,[data-radix-scroll-area-viewport]",
        ),
    });

    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Radix (dialog, drawer, select) khoá cuộn bằng data-scroll-locked trên body
    const syncLock = () =>
      document.body.hasAttribute("data-scroll-locked") ? instance.stop() : instance.start();
    const observer = new MutationObserver(syncLock);
    observer.observe(document.body, { attributes: true, attributeFilter: ["data-scroll-locked"] });

    document.documentElement.classList.add("lenis-on");
    // Gắn instance sau khi Lenis khởi tạo xong (giá trị chỉ có ở client)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- đồng bộ đối tượng ngoài React
    setLenis(instance);

    return () => {
      observer.disconnect();
      gsap.ticker.remove(tick);
      instance.destroy();
      document.documentElement.classList.remove("lenis-on");
      setLenis(null);
    };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}

/**
 * Đổi trang: Next.js tự cuộn về đầu; báo Lenis vị trí mới (trừ khi URL có #anchor) rồi đo lại
 * ScrollTrigger khi nội dung trang mới đã dựng xong. Đặt trong <Suspense> vì dùng usePathname.
 */
export function RouteScrollSync() {
  const lenis = useLenis();
  const pathname = usePathname();
  const shown = useRef(pathname);

  useEffect(() => {
    // Chỉ khi đổi trang (lần đầu vào trang giữ vị trí trình duyệt khôi phục)
    if (shown.current === pathname) return;
    shown.current = pathname;
    if (lenis && !window.location.hash) lenis.scrollTo(0, { immediate: true, force: true });
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    return () => window.clearTimeout(id);
  }, [pathname, lenis]);

  return null;
}
