"use client";

import { useEffect, useState, type RefObject } from "react";

export interface PanelView {
  /**
   * Panel đã vào màn hình đủ sâu (≥ 35%): bật hiệu ứng vào. Về false khi panel ra hẳn khỏi màn hình,
   * để lần sau cuộn tới lại diễn lại. null: chưa đo (lúc render trên server), nội dung hiện bình thường.
   */
  inView: boolean | null;
  /** Panel cách màn hình chưa tới một chiều cao màn hình: lúc bắt đầu tải phần nặng (3D, ảnh lớn) */
  near: boolean;
  /** Có ít nhất một phần panel trong màn hình (để dừng vẽ 3D khi đã cuộn qua) */
  visible: boolean;
}

/** Theo dõi vị trí một panel toàn màn hình so với khung nhìn (trang chủ, xem components/home). */
export function usePanelView(ref: RefObject<HTMLElement | null>): PanelView {
  const [view, setView] = useState<PanelView>({ inView: null, near: false, visible: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setView((prev) => {
          const visible = entry.isIntersecting;
          const deep =
            entry.intersectionRatio >= 0.35 || entry.intersectionRect.height > innerHeight * 0.5;
          const inView = deep ? true : visible ? (prev.inView ?? false) : false;
          return prev.inView === inView && prev.visible === visible
            ? prev
            : { ...prev, inView, visible };
        });
      },
      { threshold: [0, 0.15, 0.35, 0.6] },
    );
    const nearIo = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setView((prev) => (prev.near ? prev : { ...prev, near: true }));
          nearIo.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(el);
    nearIo.observe(el);
    return () => {
      io.disconnect();
      nearIo.disconnect();
    };
  }, [ref]);

  return view;
}
