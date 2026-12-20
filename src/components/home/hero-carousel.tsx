"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { getImageProps } from "next/image";
import { useTranslations } from "next-intl";
import { gsap } from "gsap";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { HeroSlide } from "@/data/home";
import { cn } from "@/lib/utils";

const INTERVAL = 6500;
/** Tỉ lệ ảnh banner gốc: desktop 1920x800, mobile 1170x1920 */
const MOBILE = { w: 1170, h: 1920 };
/** Vuốt ngang tối thiểu (px) để đổi banner */
const SWIPE = 50;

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
  const common = {
    alt,
    sizes: "100vw",
    priority,
    quality: 80,
    // Banner sau tải khi trình duyệt rảnh, không tranh băng thông với banner đầu
    loading: priority ? undefined : ("lazy" as const),
  };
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
      <img
        {...desktop}
        draggable={false}
        data-hero-media
        className="block h-auto w-full select-none"
      />
    </picture>
  );
}

/**
 * Hero carousel (SPEC F-10 mục 1). Rà theo ui-ux-pro-max và WCAG 2.2.2:
 * - Tự chuyển 6,5 giây (thanh tiến độ chạy dưới chấm đang chọn); dừng khi rê chuột/focus, có nút tạm dừng.
 * - Chuyển banner: banner mới mở ra như tấm rèm theo hướng bấm/vuốt, banner cũ trôi ngược lại,
 *   ảnh đang hiện phóng rất chậm (Ken Burns). Vuốt (chạm hoặc kéo chuột) trái/phải để đổi banner.
 * - prefers-reduced-motion: không tự chuyển, đổi banner không hiệu ứng.
 * - Slide ẩn được đánh dấu inert để Tab không đi vào link bị ẩn.
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const t = useTranslations("Home.hero");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const total = slides.length;
  const root = useRef<HTMLElement>(null);
  const previous = useRef(0);
  const direction = useRef(1);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const go = useCallback(
    (i: number, dir?: number) => {
      setIndex((current) => {
        const next = (i + total) % total;
        direction.current = dir ?? (next > current ? 1 : -1);
        return next;
      });
    },
    [total],
  );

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
    const id = window.setTimeout(() => go(index + 1, 1), INTERVAL);
    return () => window.clearTimeout(id);
  }, [autoplay, index, go]);

  // Hiệu ứng đổi banner. Layout effect: đặt trạng thái đầu trước khi trình duyệt vẽ, không nháy
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const all = el.querySelectorAll<HTMLElement>("[data-hero-slide]");
    const incoming = all[index];
    const outgoing = all[previous.current];
    const media = incoming?.querySelector<HTMLElement>("[data-hero-media]");
    const fromIndex = previous.current;
    previous.current = index;
    if (!incoming || !media) return;

    if (reducedMotion) {
      gsap.set(all, { clearProps: "all" });
      return;
    }

    const kenBurns = () => gsap.to(media, { scale: 1.07, duration: 9, ease: "none" });
    if (fromIndex === index || !outgoing) {
      // Lần đầu: chỉ phóng chậm banner đầu
      const tween = kenBurns();
      return () => {
        tween.kill();
      };
    }

    const dir = direction.current;
    const tl = gsap.timeline({ defaults: { duration: 1.15, ease: "power4.inOut" } });
    // Banner cũ đã nhận class invisible sau khi đổi state: giữ hiện trong lúc chuyển
    tl.set(outgoing, { zIndex: 1, visibility: "visible" })
      .set(incoming, { zIndex: 2, autoAlpha: 1 })
      .fromTo(
        incoming,
        { clipPath: dir > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)" },
        0,
      )
      .fromTo(media, { scale: 1.18, xPercent: dir * 6 }, { scale: 1, xPercent: 0 }, 0)
      .to(outgoing, { xPercent: -dir * 18, ease: "power3.inOut" }, 0)
      .add(() => {
        gsap.set(outgoing, { clearProps: "all" });
        gsap.set(incoming, { clearProps: "clipPath,zIndex" });
        kenBurns();
      });
    return () => {
      tl.progress(1).kill();
      gsap.killTweensOf(media);
    };
  }, [index, reducedMotion]);

  const onPointerDown = (e: React.PointerEvent) => {
    pointer.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const start = pointer.current;
    pointer.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swiped.current = true;
      go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }
  };

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={t("label")}
      data-motion-skip
      className="group/hero relative touch-pan-y overflow-hidden bg-surface"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHovering(false);
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (pointer.current = null)}
      // Vừa vuốt thì không tính là bấm vào banner
      onClickCapture={(e) => {
        if (swiped.current) {
          e.preventDefault();
          swiped.current = false;
        }
      }}
    >
      {/* Các banner chồng lên nhau trong cùng một ô lưới; banner đầu quyết định chiều cao */}
      <div className="grid">
        {slides.map((slide, i) => (
          <div
            key={slide.key}
            data-hero-slide
            role="group"
            aria-roledescription="slide"
            aria-label={t("slideOf", { index: i + 1, total })}
            inert={i !== index}
            className={cn("overflow-hidden [grid-area:1/1]", i === index ? "visible" : "invisible")}
          >
            <Link href={slide.href} className="block" draggable={false}>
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
        onClick={() => go(index - 1, -1)}
        aria-label={t("prev")}
        className="absolute top-1/2 left-4 z-10 hidden size-12 -translate-y-1/2 items-center justify-center rounded-xs bg-white/90 text-ink shadow-sm backdrop-blur transition-[background-color,color,translate] duration-300 hover:-translate-x-0.5 hover:bg-brand hover:text-white md:left-20 md:inline-flex"
      >
        <ChevronLeft className="size-6" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => go(index + 1, 1)}
        aria-label={t("next")}
        className="absolute top-1/2 right-4 z-10 hidden size-12 -translate-y-1/2 items-center justify-center rounded-xs bg-white/90 text-ink shadow-sm backdrop-blur transition-[background-color,color,translate] duration-300 hover:translate-x-0.5 hover:bg-brand hover:text-white md:right-20 md:inline-flex"
      >
        <ChevronRight className="size-6" aria-hidden />
      </button>

      {/* Chấm chỉ vị trí (chấm đang chọn có thanh tiến độ) + nút tạm dừng */}
      <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-1 md:bottom-5">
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
            className="group/dot inline-flex h-6 items-center justify-center px-1"
          >
            <span
              className={cn(
                "relative block h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-500 ease-(--ease-out-soft)",
                i === index ? "w-10 bg-white/45" : "w-1.5 bg-white/60 group-hover/dot:bg-white",
              )}
            >
              {i === index && (
                <span
                  // key đổi theo banner để thanh chạy lại từ đầu
                  key={`${index}-${autoplay}`}
                  className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-white"
                  style={
                    autoplay
                      ? { animation: `hero-progress ${INTERVAL}ms linear both` }
                      : { transform: "scaleX(1)" }
                  }
                />
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
