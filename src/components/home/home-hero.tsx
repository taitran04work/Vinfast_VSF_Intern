"use client";

/**
 * Màn mở đầu trang chủ: ảnh xe toàn màn hình (ảnh gốc không có chữ in sẵn), chữ đặt trên ảnh.
 * Tự chuyển cảnh mỗi 7 giây: ảnh mới hiện mờ dần và thu nhỏ chậm (Ken Burns), chữ trượt lên từng dòng.
 * Có nút tạm dừng (WCAG 2.2.2), vuốt ngang để đổi cảnh trên điện thoại, dừng khi tab ẩn hoặc đã cuộn qua.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowRight, Pause, Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { usePanelView } from "@/components/motion/use-panel-view";
import type { HomeHeroSlide } from "@/data/home";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const INTERVAL = 7000;

export function HomeHero({ slides }: { slides: HomeHeroSlide[] }) {
  const t = useTranslations("Home.intro");
  const th = useTranslations("Home.hero");
  const root = useRef<HTMLElement>(null);
  const view = usePanelView(root);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const running = !paused && !hidden && view.visible;

  const go = useCallback(
    (n: number) => setIndex((n + slides.length) % slides.length),
    [slides.length],
  );

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    // Người dùng tắt chuyển động: không tự chuyển cảnh
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chỉ biết sau khi chạy ở trình duyệt
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(id);
  }, [running, index, go]);

  // Vuốt ngang
  const start = useRef<{ x: number; y: number } | null>(null);

  return (
    <section
      ref={root}
      data-panel="hero"
      data-panel-theme="dark"
      data-motion-skip
      aria-roledescription="carousel"
      aria-label={t("label")}
      className="relative isolate flex min-h-panel touch-pan-y flex-col justify-end overflow-hidden bg-ink text-white"
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") start.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y))
          go(index + (dx < 0 ? 1 : -1));
      }}
    >
      {slides.map((s, i) => {
        const active = i === index;
        return (
          <div
            key={s.key}
            aria-hidden={!active}
            className={cn(
              "absolute inset-0 -z-10 transition-opacity duration-[1400ms] ease-[var(--ease-out-soft)]",
              active ? "opacity-100" : "opacity-0",
            )}
          >
            <Image
              src={s.image}
              alt=""
              fill
              priority={i === 0}
              loading={i === 0 ? undefined : "lazy"}
              sizes="100vw"
              quality={80}
              style={{ objectPosition: s.focus } as CSSProperties}
              className={cn(
                "object-cover transition-transform ease-linear",
                // Cảnh vừa rời đi giữ nguyên tỉ lệ trong lúc mờ dần, xong mới đặt lại để lần sau zoom tiếp
                active ? "scale-100 duration-[9000ms]" : "scale-[1.12] delay-[1400ms] duration-0",
              )}
            />
          </div>
        );
      })}
      {/* Lớp tối để chữ trắng đọc được trên mọi ảnh */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(5,8,14,0.82)_0%,rgba(5,8,14,0.35)_42%,rgba(5,8,14,0)_70%),linear-gradient(to_right,rgba(5,8,14,0.55)_0%,rgba(5,8,14,0)_55%)]"
      />

      <div className="mx-auto w-full max-w-[1600px] px-5 pb-10 md:px-10 md:pb-14">
        {slides.map((s, i) =>
          i === index ? (
            <div
              key={s.key}
              role="group"
              aria-roledescription="slide"
              aria-label={th("slideOf", { index: i + 1, total: slides.length })}
              className="max-w-[760px]"
            >
              <p className="overflow-hidden text-sm font-semibold tracking-[0.22em] uppercase">
                <span className="block motion-safe:animate-[line-up_0.9s_var(--ease-out-soft)_both]">
                  {t(`slides.${s.key}.eyebrow` as never)}
                </span>
              </p>
              <p className="mt-4 overflow-hidden pb-1 text-[clamp(2.5rem,6vw,5.75rem)] leading-[1.02] font-extralight tracking-[-0.035em]">
                <span className="block motion-safe:animate-[line-up_1.1s_var(--ease-out-soft)_120ms_both]">
                  {t(`slides.${s.key}.title` as never)}
                </span>
              </p>
              <p className="mt-5 max-w-[560px] text-base text-white/80 motion-safe:animate-[rise-in_1s_var(--ease-out-soft)_320ms_both] md:text-lg">
                {t(`slides.${s.key}.body` as never)}
              </p>
              <div className="mt-8 flex flex-wrap gap-3 motion-safe:animate-[rise-in_1s_var(--ease-out-soft)_440ms_both]">
                <Link
                  href={s.href}
                  className={cn(buttonVariants({ variant: "light" }), "group px-7")}
                >
                  {t(`slides.${s.key}.cta` as never)}
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden
                  />
                </Link>
                <Link
                  href="/lai-thu"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "border-white/70 bg-transparent px-7 text-white hover:bg-white/10 active:bg-white/15",
                  )}
                >
                  {t("testDrive")}
                </Link>
              </div>
            </div>
          ) : null,
        )}

        {/* Chỉ mục cảnh: số + tên, vạch chạy theo thời gian */}
        <div className="mt-10 flex items-end gap-4 md:mt-14">
          <ol className="grid flex-1 grid-cols-4 gap-3 md:gap-6">
            {slides.map((s, i) => {
              const active = i === index;
              return (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={active}
                    aria-label={th("goTo", { index: i + 1 })}
                    className="group block w-full pt-3 text-left"
                  >
                    <span className="relative block h-0.5 overflow-hidden bg-white/25">
                      <span
                        key={active ? `run-${index}` : "idle"}
                        className={cn(
                          "absolute inset-0 origin-left bg-white",
                          active
                            ? running
                              ? "animate-[hero-progress_7000ms_linear_both]"
                              : "scale-x-100"
                            : "scale-x-0",
                        )}
                      />
                    </span>
                    <span
                      className={cn(
                        "mt-3 hidden text-sm transition-colors md:block",
                        active ? "text-white" : "text-white/50 group-hover:text-white/80",
                      )}
                    >
                      <span className="mr-2 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                      {t(`slides.${s.key}.eyebrow` as never)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? th("play") : th("pause")}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-white/40 transition-colors hover:bg-white/15"
          >
            {paused ? (
              <Play className="size-4" aria-hidden />
            ) : (
              <Pause className="size-4" aria-hidden />
            )}
          </button>
        </div>
      </div>

      {/* Gợi ý cuộn */}
      <div
        aria-hidden
        className="pointer-events-none absolute right-6 bottom-28 hidden flex-col items-center gap-3 text-xs tracking-[0.25em] text-white/70 uppercase [writing-mode:vertical-rl] lg:flex"
      >
        {t("scroll")}
        <span className="relative h-16 w-px overflow-hidden bg-white/25">
          <span className="absolute inset-x-0 top-0 h-1/2 bg-white motion-safe:animate-[scroll-cue_1.8s_ease-in-out_infinite]" />
        </span>
      </div>
    </section>
  );
}
