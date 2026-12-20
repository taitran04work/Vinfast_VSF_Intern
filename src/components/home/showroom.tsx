"use client";

/**
 * Phòng trưng bày 3D trên trang chủ: một panel toàn màn hình cho ô tô, một cho xe máy điện.
 * Bên trái tên xe cỡ lớn, thông số, giá và nút; bên phải sân khấu 3D (xe trên bàn xoay, kéo để xoay,
 * đổi màu). Dải tên xe ở đáy và hai mũi tên để chuyển mẫu: xe cũ lướt ra, xe mới lướt vào cùng chiều.
 *
 * Tải trễ: three.js và model chỉ nạp khi panel cách màn hình chưa tới một chiều cao màn hình; trước
 * đó (và khi máy không có WebGL, hoặc mẫu chưa có model) hiện ảnh xe. Ra khỏi màn hình thì ngừng vẽ.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { ArrowRight, ChevronLeft, ChevronRight, Hand } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useLenis } from "@/components/motion/smooth-scroll";
import { usePanelView } from "@/components/motion/use-panel-view";
import type { Spec } from "@/data/home";
import { vehicles3D } from "@/data/vehicles-3d";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { shortPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const ShowroomScene = dynamic(() => import("@/components/three/showroom-scene"), { ssr: false });

export interface ShowroomItem {
  /** Slug trong danh mục, cũng là khoá trong vehicles3D */
  slug: string;
  name: string;
  href: string;
  image: string;
  price: number;
  specs: [Spec, Spec, Spec];
}

interface ShowroomProps {
  kind: "cars" | "scooters";
  items: ShowroomItem[];
  theme: "light" | "dark";
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Showroom({ kind, items, theme }: ShowroomProps) {
  const t = useTranslations("Home");
  const tr = useTranslations();
  const locale = useLocale() as AppLocale;
  const root = useRef<HTMLElement>(null);
  const view = usePanelView(root);
  const dark = theme === "dark";

  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const item = items[index]!;
  const model = vehicles3D[item.slug] ?? null;
  const [colorId, setColorId] = useState<string | null>(null);
  const color = model ? (model.colors.find((c) => c.id === colorId) ?? model.colors[0]!) : null;

  const go = useCallback(
    (next: number, dir?: number) => {
      const n = (next + items.length) % items.length;
      if (n === index) return;
      setDirection(dir ?? (n > index ? 1 : -1));
      setIndex(n);
    },
    [index, items.length],
  );

  // 3D: bật khi có WebGL và người dùng không tắt chuyển động… (reduced motion vẫn xem 3D, chỉ không tự xoay)
  const [webgl, setWebgl] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chỉ biết sau khi chạy ở trình duyệt
    setWebgl(hasWebGL());
    setReducedMotion(matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const use3D = webgl && view.near;

  // Model đã vẽ xong (slug). Ảnh xe che sân khấu tới khi model của mẫu đang chọn sẵn sàng
  const [readySlug, setReadySlug] = useState<string | null>(null);
  const [everReady, setEverReady] = useState(false);
  const onReady = useCallback((slug: string) => {
    setReadySlug(slug);
    setEverReady(true);
  }, []);
  const showPhoto = !use3D || !model || !everReady;
  const pending = use3D && !!model && everReady && readySlug !== item.slug;

  // Vận tốc cuộn cho bàn xoay
  const lenis = useLenis();
  const velocity = useRef(0);
  useEffect(() => {
    if (!lenis) return;
    const onScroll = (l: { velocity: number }) => {
      velocity.current = l.velocity;
    };
    return lenis.on("scroll", onScroll);
  }, [lenis]);

  const preload = useMemo(
    () =>
      [items[(index + 1) % items.length], items[(index - 1 + items.length) % items.length]]
        .map((i) => (i ? vehicles3D[i.slug]?.modelUrl : undefined))
        .filter((u): u is string => !!u),
    [index, items],
  );

  const short = shortPrice(item.price, locale);
  const price = tr(`Price.${short.unit}`, { value: short.value });
  const counter = (n: number) => String(n).padStart(2, "0");
  const dirStyle = { "--dir": direction } as CSSProperties;

  return (
    <section
      ref={root}
      data-panel={kind}
      data-panel-theme={theme}
      data-motion-skip
      data-inview={view.inView === null ? undefined : String(view.inView)}
      aria-labelledby={`showroom-${kind}`}
      className={cn(
        "relative flex min-h-panel flex-col overflow-hidden",
        dark
          ? "bg-[radial-gradient(120%_80%_at_70%_55%,#22324d_0%,#0d1424_55%,#070b14_100%)] text-white"
          : "bg-[radial-gradient(120%_80%_at_70%_55%,#ffffff_0%,#eef1f5_55%,#dfe4ea_100%)] text-ink",
      )}
    >
      {/* Tên xe cỡ lớn làm nền phía sau sân khấu */}
      <p
        key={`ghost-${item.slug}`}
        aria-hidden
        style={dirStyle}
        className={cn(
          "pointer-events-none absolute top-[44%] right-0 left-0 -translate-y-1/2 text-center text-[clamp(6rem,19vw,20rem)] leading-none font-black tracking-[-0.04em] whitespace-nowrap select-none motion-safe:animate-[ghost-in_1.1s_var(--ease-out-soft)_both] lg:left-[28%]",
          dark ? "text-white/[0.045]" : "text-ink/[0.045]",
        )}
      >
        {item.name}
      </p>

      <div className="relative mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-4 px-5 pt-8 md:px-10 lg:grid-cols-12 lg:gap-0 lg:pt-6">
        {/* Thông tin xe */}
        <div className="z-10 flex flex-col justify-center lg:col-span-4 lg:py-10">
          <h2
            id={`showroom-${kind}`}
            className={cn(
              "flex reveal-item items-center gap-3 text-sm font-semibold tracking-[0.2em] uppercase",
              dark ? "text-white/70" : "text-brand",
            )}
          >
            <span className="h-px w-8 bg-current" aria-hidden />
            {t(`${kind}.title`)}
          </h2>

          <div key={item.slug} style={dirStyle} aria-live="polite">
            <p className="mt-5 text-[clamp(2.75rem,5.2vw,5.5rem)] leading-[0.95] font-extralight tracking-[-0.035em] motion-safe:animate-[slide-in-x_0.8s_var(--ease-out-soft)_both]">
              {item.name}
            </p>
            {kind === "cars" && (
              <p
                className={cn(
                  "mt-3 text-lg motion-safe:animate-[slide-in-x_0.8s_var(--ease-out-soft)_80ms_both]",
                  dark ? "text-white/70" : "text-muted",
                )}
              >
                {t(`showroom.taglines.${item.slug}` as never)}
              </p>
            )}

            <dl className="mt-8 grid grid-cols-3 items-end gap-4 motion-safe:animate-[slide-in-x_0.8s_var(--ease-out-soft)_140ms_both] lg:max-w-[440px]">
              {item.specs.map((s) => (
                <SpecItem key={s.label} spec={s} dark={dark} />
              ))}
            </dl>

            <p
              className={cn(
                "mt-7 text-base motion-safe:animate-[slide-in-x_0.8s_var(--ease-out-soft)_200ms_both]",
                dark ? "text-white/80" : "text-ink",
              )}
            >
              {tr("Common.priceFrom", { price })}
            </p>
          </div>

          <div
            className="mt-6 flex reveal-item flex-wrap gap-3"
            style={{ "--i": 3 } as CSSProperties}
          >
            {kind === "cars" ? (
              <>
                <Link href={item.href} className={cn(buttonVariants(), "group px-7")}>
                  {t("showroom.explore", { name: item.name })}
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden
                  />
                </Link>
                <Link
                  href="/lai-thu"
                  className={cn(buttonVariants({ variant: dark ? "light" : "secondary" }), "px-7")}
                >
                  {tr("Common.testDrive")}
                </Link>
              </>
            ) : (
              <>
                <Link href="/xe-may-dien" className={cn(buttonVariants(), "group px-7")}>
                  {t("showroom.allScooters")}
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden
                  />
                </Link>
                <Link
                  href="/dat-coc/xe-may-dien"
                  className={cn(buttonVariants({ variant: dark ? "light" : "secondary" }), "px-7")}
                >
                  {tr("Common.deposit")}
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Sân khấu */}
        <div
          className="relative min-h-[44svh] reveal-item lg:col-span-8 lg:mr-8 lg:min-h-0"
          style={{ "--i": 1 } as CSSProperties}
        >
          {use3D && (
            <div
              className={cn(
                // Hai mép mờ dần: xe lướt ra / vào không bị cắt thẳng ở mép khung
                "absolute inset-0 [mask-image:linear-gradient(to_right,transparent_0,black_14%,black_90%,transparent_100%)] transition-opacity duration-700",
                showPhoto ? "opacity-0" : "opacity-100",
              )}
            >
              <ShowroomScene
                vehicle={model}
                color={color}
                direction={direction}
                azimuth={kind === "cars" ? 0.62 : 1.2}
                active={view.visible}
                reducedMotion={reducedMotion}
                scrollVelocity={velocity}
                preload={preload}
                onReady={onReady}
              />
            </div>
          )}
          {(showPhoto || !model) && (
            <div
              key={`photo-${item.slug}`}
              style={dirStyle}
              className="pointer-events-none absolute inset-x-0 top-1/2 aspect-[100/53] -translate-y-1/2 motion-safe:animate-[car-drive-in_900ms_var(--ease-out-soft)_both]"
            >
              <Image
                src={item.image}
                alt={item.name}
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-contain"
              />
            </div>
          )}
          {pending && (
            <span
              aria-hidden
              className={cn(
                "absolute top-1/2 left-1/2 size-8 -translate-1/2 animate-spin rounded-full border-2 border-t-transparent",
                dark ? "border-white/60" : "border-ink/40",
              )}
            />
          )}

          {/* Gợi ý kéo + chọn màu */}
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-wrap items-end justify-between gap-4 px-2 lg:right-10">
            {use3D && model && !showPhoto && (
              <p
                className={cn(
                  "flex items-center gap-2 text-sm",
                  dark ? "text-white/60" : "text-muted",
                )}
              >
                <Hand
                  className="size-4 motion-safe:animate-[nudge_2.4s_ease-in-out_infinite]"
                  aria-hidden
                />
                {t("showroom.dragHint")}
              </p>
            )}
            {model && use3D && !showPhoto && (
              <div
                role="radiogroup"
                aria-label={t("showroom.colorLabel")}
                className="pointer-events-auto flex gap-2.5"
              >
                {model.colors.map((c) => {
                  const selected = c.id === color?.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={c.name}
                      title={c.name}
                      onClick={() => setColorId(c.id)}
                      className={cn(
                        "size-7 rounded-full ring-offset-2 transition-[box-shadow,scale] duration-300 hover:scale-110",
                        dark ? "ring-offset-[#0d1424]" : "ring-offset-[#eef1f5]",
                        selected
                          ? dark
                            ? "ring-2 ring-white"
                            : "ring-2 ring-ink"
                          : "ring-1 ring-black/15",
                      )}
                      style={{ background: c.swatch }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dải chọn mẫu */}
      <div
        className={cn("relative reveal-item border-t", dark ? "border-white/10" : "border-ink/10")}
        style={{ "--i": 4 } as CSSProperties}
      >
        <div className="mx-auto flex max-w-[1600px] items-center gap-2 px-3 md:px-8">
          <span
            className={cn(
              "hidden w-16 shrink-0 text-sm tabular-nums md:block",
              dark ? "text-white/50" : "text-muted",
            )}
            aria-hidden
          >
            {counter(index + 1)} / {counter(items.length)}
          </span>
          <button
            type="button"
            onClick={() => go(index - 1, -1)}
            aria-label={t("showcase.prev")}
            className={cn(
              "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors",
              dark ? "hover:bg-white/10" : "hover:bg-ink/5",
            )}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <div
            role="group"
            aria-label={t(`${kind}.modelLabel`)}
            className="flex min-w-0 flex-1 snap-x [scrollbar-width:none] gap-1 overflow-x-auto lg:justify-center"
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") go(index + 1, 1);
              else if (e.key === "ArrowLeft") go(index - 1, -1);
              else return;
              e.preventDefault();
              requestAnimationFrame(() =>
                e.currentTarget
                  .querySelector<HTMLButtonElement>("[aria-pressed=true]")
                  ?.focus({ preventScroll: true }),
              );
            }}
          >
            {items.map((v, i) => {
              const active = i === index;
              return (
                <button
                  key={v.slug}
                  type="button"
                  aria-pressed={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => go(i)}
                  className={cn(
                    "relative shrink-0 snap-center px-4 py-5 text-sm font-medium whitespace-nowrap transition-colors duration-300 md:text-base",
                    active
                      ? dark
                        ? "text-white"
                        : "text-ink"
                      : dark
                        ? "text-white/45 hover:text-white/80"
                        : "text-ink/40 hover:text-ink/75",
                  )}
                >
                  {v.name}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-x-4 top-0 h-0.5 origin-left bg-brand transition-transform duration-500 ease-[var(--ease-out-soft)]",
                      active ? "scale-x-100" : "scale-x-0",
                    )}
                  />
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => go(index + 1, 1)}
            aria-label={t("showcase.next")}
            className={cn(
              "inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors",
              dark ? "hover:bg-white/10" : "hover:bg-ink/5",
            )}
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <span className="hidden w-16 shrink-0 md:block" aria-hidden />
        </div>
      </div>
    </section>
  );
}

function SpecItem({ spec, dark }: { spec: Spec; dark: boolean }) {
  const t = useTranslations("Home");
  const format = useFormatter();
  const value =
    spec.num !== undefined
      ? `${spec.approx ? "~" : ""}${format.number(spec.num)}`
      : spec.textKey
        ? t(`specValues.${spec.textKey}`)
        : spec.text;
  return (
    // dt đứng trước dd trong HTML (đúng chuẩn <dl>), đảo thứ tự hiển thị bằng flex-col-reverse
    <div className="flex flex-col-reverse">
      <dt
        className={cn(
          "mt-1 text-xs leading-snug md:text-sm",
          dark ? "text-white/55" : "text-muted",
        )}
      >
        {t(`specs.${spec.label}`)}
      </dt>
      <dd>
        <span className="text-2xl font-light tracking-tight md:text-[1.75rem]">{value}</span>
        {spec.unit && (
          <span className={cn("ml-1 text-xs", dark ? "text-white/70" : "text-muted")}>
            {t(`units.${spec.unit}`)}
          </span>
        )}
      </dd>
    </div>
  );
}
