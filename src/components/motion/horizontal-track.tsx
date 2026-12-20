"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Dải nội dung lướt ngang theo cuộn dọc (desktop): section được ghim lại, cuộn chuột xuống thì
 * dải thẻ trượt từ phải sang trái, ảnh trong từng thẻ trôi nhẹ (parallax) và có thanh tiến độ.
 *
 * Mobile / giảm chuyển động / không đủ nội dung để trượt: dải cuộn ngang gốc có scroll-snap
 * (vuốt tay), không ghim. HTML giống nhau ở mọi chế độ nên không lệch khi hydrate.
 *
 * `children` là các `<li>`; ảnh cần parallax gắn `data-track-media`.
 */
export function HorizontalTrack({
  children,
  label,
  className,
  listClassName,
}: {
  children: React.ReactNode;
  label?: string;
  className?: string;
  listClassName?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        const track = list.current!;
        const section = root.current!.closest("section") ?? root.current!;
        const distance = () => Math.max(0, track.scrollWidth - track.clientWidth);
        if (distance() < 80) return;

        root.current!.dataset.pinned = "";
        // Panel toàn màn hình (trang chủ) ghim ngay dưới header; section thường thấp hơn màn hình
        // thì ghim giữa màn hình, cao hơn thì ghim sát dưới header
        const header = () => document.querySelector("header")?.getBoundingClientRect().height ?? 80;
        const start = () =>
          section.hasAttribute("data-panel")
            ? `top top+=${header()}`
            : section.getBoundingClientRect().height < window.innerHeight * 0.92
              ? "center center"
              : `top top+=${header()}`;

        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: section,
            pin: section,
            start,
            end: () => `+=${distance()}`,
            scrub: 0.9,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => gsap.set(bar.current, { scaleX: self.progress }),
          },
        });

        track.querySelectorAll<HTMLElement>("[data-track-media]").forEach((media) => {
          gsap.fromTo(
            media,
            { xPercent: 7, scale: 1.16 },
            {
              xPercent: -7,
              scale: 1.16,
              ease: "none",
              scrollTrigger: {
                trigger: media.parentElement,
                containerAnimation: tween,
                start: "left right",
                end: "right left",
                scrub: true,
              },
            },
          );
        });

        return () => delete root.current?.dataset.pinned;
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      data-horizontal-track
      className={cn("group/track relative overflow-x-clip", className)}
    >
      <ul
        ref={list}
        aria-label={label}
        className={cn(
          "flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto pb-2 md:gap-6",
          // Khi ghim: bỏ cuộn gốc, GSAP dịch cả dải
          "group-data-pinned/track:snap-none group-data-pinned/track:overflow-visible",
          listClassName,
        )}
      >
        {children}
      </ul>
      <div
        aria-hidden
        className="mt-6 hidden h-0.5 w-full overflow-hidden rounded-full bg-black/10 group-data-pinned/track:block"
      >
        <div ref={bar} className="h-full origin-left scale-x-0 bg-brand" />
      </div>
    </div>
  );
}
