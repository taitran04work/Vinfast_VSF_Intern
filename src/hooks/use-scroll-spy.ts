"use client";

import { useEffect, useState } from "react";

/**
 * Trả về id của section đang xem: section cuối cùng có mép trên đã qua mốc `ratio` chiều cao màn hình.
 * Tính theo vị trí cuộn (không dùng IntersectionObserver) để vẫn đúng khi nhảy thẳng qua nhiều section.
 */
export function useScrollSpy(ids: readonly string[], ratio = 0.35) {
  const [active, setActive] = useState(ids[0] ?? "");

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const mark = window.innerHeight * ratio;
      let current = ids[0] ?? "";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= mark) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids, ratio]);

  return active;
}
