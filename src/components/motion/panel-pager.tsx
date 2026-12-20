"use client";

/**
 * Cuộn theo panel cho trang chủ: mỗi lần lăn chuột / vuốt touchpad / PageDown là trượt mượt sang
 * đúng panel kế tiếp ([data-panel] trong trang), không dừng lửng giữa hai phần.
 *
 * - Panel ghim ngang (HorizontalTrack) được đi qua từng thẻ một, hết thẻ mới sang panel sau.
 * - Panel cao hơn màn hình được chia thêm điểm dừng theo từng màn hình, phần cuối là footer.
 * - Chỉ bật trên màn hình lớn có chuột (≥ 1024 × 640) và khi cuộn mượt (Lenis) đang chạy; điện thoại,
 *   người dùng giảm chuyển động, hộp thoại / menu / bản đồ đang mở thì cuộn bình thường.
 * - Thanh cuộn, Home/End, link #neo vẫn hoạt động như cũ.
 *
 * Bên phải màn hình có dãy chấm chỉ panel hiện tại, bấm để tới panel đó.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";
import { cn } from "@/lib/utils";
import { setWheelInterceptor, useLenis } from "./smooth-scroll";

const ENABLE_QUERY = "(min-width: 1024px) and (min-height: 640px) and (pointer: fine)";
/** Không chiếm lăn chuột khi con trỏ / tiêu điểm ở trong các vùng này */
const PASSTHROUGH =
  "[data-lenis-prevent],[role=dialog],[role=menu],[role=listbox],.leaflet-container,input,textarea,select,[contenteditable=true]";
const KEY_PASSTHROUGH = `${PASSTHROUGH},[role=radiogroup],[role=slider],[role=tablist]`;
/** Hai lần lăn cách nhau ít hơn khoảng này coi là cùng một cú vuốt (quán tính touchpad) */
const GESTURE_GAP = 180;

interface PanelInfo {
  key: string;
  start: number;
  theme: string;
}

function headerHeight() {
  return document.querySelector("header")?.getBoundingClientRect().height ?? 0;
}

/** Các vị trí dừng (px) theo thứ tự, cùng vị trí bắt đầu từng panel */
function measure(lenis: Lenis): { stops: number[]; panels: PanelInfo[] } {
  const offset = headerHeight();
  const viewport = window.innerHeight - offset;
  const limit = lenis.limit;
  const triggers = ScrollTrigger.getAll();
  const stops: number[] = [];
  const panels: PanelInfo[] = [];

  for (const el of document.querySelectorAll<HTMLElement>("[data-panel]")) {
    const pin = triggers.find((st) => st.pin === el);
    // Đang ghim thì vị trí của chính panel bị cố định, đo theo ScrollTrigger
    const start = pin
      ? pin.start
      : Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
    panels.push({ key: el.dataset.panel ?? "", start, theme: el.dataset.panelTheme ?? "light" });
    stops.push(start);

    if (pin) {
      // Từng thẻ một: số bước theo bề ngang một thẻ
      const card = el.querySelector<HTMLElement>("[data-horizontal-track] li");
      const step = card ? card.offsetWidth + 24 : viewport;
      const steps = Math.max(1, Math.round((pin.end - pin.start) / step));
      for (let i = 1; i <= steps; i++) stops.push(pin.start + ((pin.end - pin.start) * i) / steps);
    } else {
      const extra = el.offsetHeight - viewport;
      if (extra > 8) {
        for (let y = viewport; y < extra; y += viewport) stops.push(start + y);
        stops.push(start + extra);
      }
    }
  }
  stops.push(limit);

  const unique = [...new Set(stops.map((s) => Math.round(Math.min(Math.max(s, 0), limit))))].sort(
    (a, b) => a - b,
  );
  return { stops: unique, panels };
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function PanelPager() {
  const t = useTranslations("Home.panels");
  const lenis = useLenis();
  const [enabled, setEnabled] = useState(false);
  const [panels, setPanels] = useState<PanelInfo[]>([]);
  const [current, setCurrent] = useState(0);
  const animating = useRef(false);

  // Bật / tắt theo kích thước màn hình
  useEffect(() => {
    if (!lenis) return;
    const mq = matchMedia(ENABLE_QUERY);
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [lenis]);

  const scrollToY = useCallback(
    (target: number) => {
      if (!lenis) return;
      const distance = Math.abs(target - lenis.animatedScroll);
      if (distance < 2) return;
      const viewport = window.innerHeight;
      const duration = Math.min(1.25, 0.75 + (distance / viewport) * 0.4);
      animating.current = true;
      const release = setTimeout(() => (animating.current = false), duration * 1000 + 250);
      lenis.scrollTo(target, {
        duration,
        easing: easeInOut,
        lock: true,
        force: true,
        onComplete: () => {
          clearTimeout(release);
          // Chờ một nhịp để đuôi quán tính của touchpad không kích hoạt thêm lần nữa
          setTimeout(() => (animating.current = false), 60);
        },
      });
    },
    [lenis],
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      if (!lenis) return;
      const { stops } = measure(lenis);
      const y = lenis.animatedScroll;
      const target =
        dir > 0 ? stops.find((s) => s > y + 4) : [...stops].reverse().find((s) => s < y - 4);
      if (target !== undefined) scrollToY(target);
    },
    [lenis, scrollToY],
  );

  // Lăn chuột: chặn trong Lenis (virtualScroll) để tự quyết định điểm đến
  useEffect(() => {
    if (!lenis || !enabled) return;
    let last = 0;
    let lastAbs = 0;
    setWheelInterceptor(({ deltaX, deltaY, event }) => {
      if (event.type !== "wheel" || event.ctrlKey) return true;
      if (lenis.isStopped) return true;
      const target = event.target as Element | null;
      if (target?.closest?.(PASSTHROUGH)) return true;
      if (Math.abs(deltaX) > Math.abs(deltaY)) return true;
      if (event.cancelable) event.preventDefault();

      const now = performance.now();
      const abs = Math.abs(deltaY);
      // Cú vuốt mới: sau một khoảng lặng, hoặc lực vuốt tăng vọt giữa lúc quán tính đang giảm
      const fresh = now - last > GESTURE_GAP || (abs > lastAbs * 1.8 && abs > 40);
      last = now;
      lastAbs = abs;
      if (animating.current || !fresh || abs < 2) return false;
      step(deltaY > 0 ? 1 : -1);
      return false;
    });
    return () => setWheelInterceptor(null);
  }, [lenis, enabled, step]);

  // Bàn phím: PageDown / PageUp / mũi tên / Space
  useEffect(() => {
    if (!lenis || !enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || lenis.isStopped) return;
      const target = e.target as HTMLElement;
      if (target.closest(KEY_PASSTHROUGH)) return;
      const isButton = !!target.closest("button,a,summary,[role=button]");
      let dir: 1 | -1 | 0 = 0;
      if (e.key === "PageDown" || e.key === "ArrowDown") dir = 1;
      else if (e.key === "PageUp" || e.key === "ArrowUp") dir = -1;
      else if (e.key === " " && !isButton) dir = e.shiftKey ? -1 : 1;
      if (!dir) return;
      e.preventDefault();
      if (!animating.current) step(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lenis, enabled, step]);

  // Panel hiện tại cho dãy chấm
  useEffect(() => {
    if (!lenis || !enabled) return;
    let list: PanelInfo[] = [];
    const remeasure = () => {
      list = measure(lenis).panels;
      setPanels(list);
    };
    const onScroll = () => {
      const probe = lenis.animatedScroll + window.innerHeight * 0.45;
      let i = 0;
      list.forEach((p, k) => {
        if (p.start <= probe) i = k;
      });
      setCurrent(i);
    };
    remeasure();
    onScroll();
    ScrollTrigger.addEventListener("refresh", remeasure);
    const off = lenis.on("scroll", onScroll);
    window.addEventListener("resize", remeasure);
    return () => {
      ScrollTrigger.removeEventListener("refresh", remeasure);
      off();
      window.removeEventListener("resize", remeasure);
    };
  }, [lenis, enabled]);

  if (!enabled || panels.length < 2) return null;
  const dark = panels[current]?.theme === "dark";

  return (
    <nav
      aria-label={t("label")}
      className="fixed top-1/2 right-5 z-30 hidden -translate-y-1/2 lg:block"
    >
      <ol className="flex flex-col items-end gap-1">
        {panels.map((p, i) => {
          const active = i === current;
          return (
            <li key={p.key}>
              <button
                type="button"
                onClick={() => scrollToY(p.start)}
                aria-current={active ? "true" : undefined}
                className="group flex h-7 items-center gap-3"
              >
                <span
                  className={cn(
                    "text-xs font-medium tracking-wide whitespace-nowrap opacity-0 transition-[opacity,translate] duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                    active ? "translate-x-0" : "translate-x-2",
                    dark ? "text-white" : "text-ink",
                  )}
                >
                  {t(p.key as never)}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "block h-0.5 rounded-full transition-[width,background-color] duration-500 ease-[var(--ease-out-soft)]",
                    active
                      ? "w-8 bg-brand"
                      : dark
                        ? "w-4 bg-white/50 group-hover:bg-white"
                        : "w-4 bg-ink/30 group-hover:bg-ink",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
