"use client";

import { useCallback, useEffect, useState } from "react";
import { getImageProps } from "next/image";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { HeroSlide } from "@/data/home";
import { cn } from "@/lib/utils";

const INTERVAL = 6000;
/** Tỉ lệ ảnh banner gốc: desktop 1920x800, mobile 1170x1920 */
const MOBILE = { w: 1170, h: 1920 };

/** Ảnh hero theo màn hình: desktop ngang, mobile dùng ảnh dọc riêng (art direction). */
function HeroPicture({
  slide,
  alt,
  priority,
}: {
  slide: HeroSlide;
  alt: string;
  priority: boolean;
}) {
  const common = { alt, sizes: "100vw", priority, quality: 80 };
  const {
    props: { srcSet: mobileSrcSet },
  } = getImageProps({ ...common, src: slide.mobile, width: MOBILE.w, height: MOBILE.h });
  const { props: desktop } = getImageProps({
    ...common,
    src: slide.desktop,
    width: 1920,
    height: 800,
  });
  return (
    <picture>
      <source
        media="(max-width: 1023px)"
        srcSet={mobileSrcSet}
        width={MOBILE.w}
        height={MOBILE.h}
      />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt nằm trong desktop props */}
      <img {...desktop} className="block h-auto w-full" />
    </picture>
  );
}

/**
 * Hero carousel (SPEC F-10 mục 1). Rà theo ui-ux-pro-max và WCAG 2.2.2:
 * - Tự chuyển 6 giây; dừng khi rê chuột hoặc focus vào banner; có nút tạm dừng/tiếp tục.
 * - prefers-reduced-motion: không tự chuyển, chuyển slide không trượt.
 * - Slide ẩn được đánh dấu inert để Tab không đi vào link bị ẩn.
 * TODO(T-12): slide đầu là cảnh 3D xe xoay chậm (cải tiến F-30).
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const t = useTranslations("Home.hero");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const total = slides.length;

  const go = useCallback((i: number) => setIndex((i + total) % total), [total]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const autoplay = !paused && !hovering && !reducedMotion;
  useEffect(() => {
    if (!autoplay) return;
    const id = window.setTimeout(() => go(index + 1), INTERVAL);
    return () => window.clearTimeout(id);
  }, [autoplay, index, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("label")}
      className="group/hero relative overflow-hidden bg-surface"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHovering(false);
      }}
    >
      <div
        className="flex transition-transform duration-700 ease-(--ease-out-soft) motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((slide, i) => (
          <div
            key={slide.key}
            role="group"
            aria-roledescription="slide"
            aria-label={t("slideOf", { index: i + 1, total })}
            inert={i !== index}
            className="w-full shrink-0"
          >
            <Link href={slide.href} className="block">
              <HeroPicture
                slide={slide}
                alt={t(`slides.${slide.key}` as "slides.vf6")}
                priority={i === 0}
              />
            </Link>
          </div>
        ))}
      </div>

      {/* Nút trái/phải như site gốc: ô vuông trắng */}
      <button
        type="button"
        onClick={() => go(index - 1)}
        aria-label={t("prev")}
        className="absolute top-1/2 left-4 hidden size-12 -translate-y-1/2 items-center justify-center rounded-xs bg-white text-ink shadow-sm transition-colors hover:bg-brand hover:text-white md:left-20 md:inline-flex"
      >
        <ChevronLeft className="size-6" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => go(index + 1)}
        aria-label={t("next")}
        className="absolute top-1/2 right-4 hidden size-12 -translate-y-1/2 items-center justify-center rounded-xs bg-white text-ink shadow-sm transition-colors hover:bg-brand hover:text-white md:right-20 md:inline-flex"
      >
        <ChevronRight className="size-6" aria-hidden />
      </button>

      {/* Chấm chỉ vị trí + nút tạm dừng */}
      <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1 md:bottom-5">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? t("play") : t("pause")}
          className="mr-1 inline-flex size-8 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/50"
        >
          {paused ? (
            <Play className="size-3.5" aria-hidden />
          ) : (
            <Pause className="size-3.5" aria-hidden />
          )}
        </button>
        {slides.map((slide, i) => (
          <button
            key={slide.key}
            type="button"
            onClick={() => go(i)}
            aria-label={t("goTo", { index: i + 1 })}
            aria-current={i === index ? "true" : undefined}
            className="group/dot inline-flex size-6 items-center justify-center"
          >
            <span
              className={cn(
                "block h-1.5 rounded-full transition-all duration-300",
                i === index ? "w-6 bg-white" : "w-1.5 bg-white/60 group-hover/dot:bg-white",
              )}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
