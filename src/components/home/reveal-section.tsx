"use client";

import { useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { reveal } from "@/data/home";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * "Mãnh liệt vì tương lai xanh" (SPEC F-10 mục 5): cuộn trang tới đâu, chiếc VF 9 (nhìn từ trên)
 * chạy từ bên phải lên đỉnh quả địa cầu tới đó, quả cầu lớn dần. Cuộn ngược thì chạy ngược (scrub).
 *
 * Theo skill gsap-react / gsap-scrolltrigger: useGSAP có scope để tự dọn khi rời trang,
 * gsap.matchMedia để người bật "giảm chuyển động" thấy ngay trạng thái cuối, không animation.
 * HTML ban đầu là trạng thái cuối, nên khi JS chưa chạy ảnh vẫn hiện đầy đủ.
 */
export function RevealSection() {
  const t = useTranslations("Home.reveal");
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: "[data-reveal-stage]",
            start: "top 90%",
            // Xong khi panel vừa vào hẳn màn hình (trang chủ cuộn theo panel, dừng ngay dưới header)
            end: "top 20%",
            scrub: 0.6,
          },
        });
        tl.from(
          "[data-reveal-car]",
          { xPercent: 140, yPercent: 60, rotate: 28, autoAlpha: 0, ease: "power1.out" },
          0,
        ).from("[data-reveal-globe]", { scale: 0.9, transformOrigin: "50% 100%", ease: "none" }, 0);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="reveal-title"
      data-motion-skip
      data-panel="green"
      className="flex min-h-panel flex-col justify-center overflow-hidden bg-surface pt-12"
    >
      <div className="mx-auto max-w-[1400px] px-4 text-center md:px-8">
        <h2 id="reveal-title" className="heading-section">
          {t("title")}
        </h2>
        <p className="mt-4 text-base text-muted md:text-lg">{t("body")}</p>
      </div>

      {/* Khung theo tỉ lệ cố định để vị trí xe so với quả cầu đúng ở mọi bề ngang */}
      <div
        data-reveal-stage
        className="relative mx-auto mt-8 aspect-[1200/460] w-full max-w-[min(1200px,calc((100svh-var(--spacing-header)-14rem)*2.6))]"
      >
        <div
          data-reveal-globe
          className="absolute bottom-0 left-1/2 aspect-[607/229] w-[60%] -translate-x-1/2 will-change-transform md:w-1/2"
        >
          <Image
            src={reveal.globe}
            alt={t("globeAlt")}
            fill
            sizes="(max-width: 768px) 60vw, 610px"
            className="object-contain object-bottom"
          />
        </div>
        {/* Ảnh xe có nền trắng: multiply để nền hoà vào màu nền section */}
        <div
          data-reveal-car
          className="absolute bottom-[40%] left-1/2 aspect-[920/462] w-[40%] -translate-x-1/2 will-change-transform md:bottom-[43%] md:w-[34%]"
        >
          <Image
            src={reveal.car}
            alt={t("carAlt")}
            fill
            sizes="(max-width: 768px) 40vw, 410px"
            className="object-contain mix-blend-multiply"
          />
        </div>
      </div>
    </section>
  );
}
