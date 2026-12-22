"use client";

/**
 * Trình xem 3D xe (SPEC F-30, T-12): lớp giao diện bọc ngoài cảnh 3D.
 *
 * - Ảnh xe đúng màu đang chọn hiện ngay (placeholder) và mờ dần khi cảnh 3D vẽ xong khung đầu.
 * - Cảnh 3D (three + drei) chỉ tải khi viewer sắp vào màn hình (IntersectionObserver).
 * - Không có WebGL, hoặc lỗi tải model: giữ ảnh (đổi theo màu), báo ngắn gọn.
 * - Máy yếu / bật tiết kiệm dữ liệu: chờ người dùng bấm "Xem mô hình 3D" mới tải.
 * - Màu do component cha điều khiển qua `colorId` (đồng bộ với ô chọn màu bên ngoài).
 *
 * Dùng: <VehicleViewer vehicle={vehicles3D["vf-3"]} colorId={color} className="aspect-[16/10]" />
 * T-13: hotspot tính năng (bấm thì camera bay tới, thẻ mô tả hiện ở góc), chế độ Ngoại thất / Nội thất
 * (nội thất là ảnh, xem interior-gallery.tsx; xe chưa có ảnh nội thất thì không hiện nút chuyển).
 */
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Box, Hand, Pause, Play, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Vehicle3D } from "@/data/vehicles-3d";
import type { ViewerApi } from "./vehicle-scene";
import { InteriorGallery } from "./interior-gallery";

const VehicleScene = dynamic(() => import("./vehicle-scene"), { ssr: false });

type Mode = "poster" | "loading" | "ready" | "optin" | "fallback" | "error";

interface VehicleViewerProps {
  vehicle: Vehicle3D;
  colorId: string;
  className?: string;
  /** Ảnh placeholder ưu tiên tải (viewer nằm ở màn hình đầu) */
  priority?: boolean;
  sizes?: string;
}

export function VehicleViewer({
  vehicle,
  colorId,
  className,
  priority = false,
  sizes = "(min-width: 1024px) 60vw, 100vw",
}: VehicleViewerProps) {
  const t = useTranslations("Viewer");
  const color = vehicle.colors.find((c) => c.id === colorId) ?? vehicle.colors[0]!;

  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<ViewerApi | null>(null);
  /** Nút hotspot theo id; cảnh 3D đặt vị trí từng nút mỗi khung hình (xem placeHotspots) */
  const hotspotEls = useRef(new Map<string, HTMLElement>());
  // Trạng thái bên ngoài React (thiết bị, tuỳ chọn hệ điều hành, tab) đọc qua useSyncExternalStore
  const capability = useSyncExternalStore(noopSubscribe, detectCapability, () => "unknown");
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  const tabVisible = useSyncExternalStore(subscribeVisibility, getTabVisible, () => true);

  /** Đã bắt đầu tải 3D: viewer sắp vào màn hình (máy đủ mạnh) hoặc người dùng bấm "Xem 3D" */
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<"idle" | "ready" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [onScreen, setOnScreen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [interacted, setInteracted] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [view, setView] = useState<"exterior" | "interior">("exterior");
  const hasInterior = vehicle.interior.length > 0;
  const interior = hasInterior && view === "interior";

  const mode: Mode =
    capability === "none"
      ? "fallback"
      : status === "error"
        ? "error"
        : status === "ready"
          ? "ready"
          : started
            ? "loading"
            : capability === "limited"
              ? "optin"
              : "poster";

  // Sắp vào màn hình (sớm 300px) thì bắt đầu tải; đang thấy thì cho tự xoay
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setStarted(true);
        near.disconnect();
      },
      { rootMargin: "300px" },
    );
    const visible = new IntersectionObserver(([entry]) => setOnScreen(!!entry?.isIntersecting), {
      threshold: 0.2,
    });
    if (capability === "full") near.observe(el);
    visible.observe(el);
    return () => {
      near.disconnect();
      visible.disconnect();
    };
  }, [capability]);

  const handleProgress = useCallback((p: number) => setProgress(p), []);
  const handleReady = useCallback(() => setStatus("ready"), []);
  const handleError = useCallback(() => setStatus("error"), []);
  const handleSelectHotspot = useCallback((id: string | null) => {
    setActiveHotspot(id);
    if (id) setInteracted(true);
  }, []);

  const hotspotLabels = Object.fromEntries(
    vehicle.hotspots.map((h) => [h.id, t(`hotspots.${vehicle.slug}.${h.id}.title` as never)]),
  );
  const active = vehicle.hotspots.find((h) => h.id === activeHotspot);

  const showScene = mode === "loading" || mode === "ready";
  const ready = mode === "ready";

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && activeHotspot) {
      e.preventDefault();
      setActiveHotspot(null);
      return;
    }
    const api = apiRef.current;
    if (!ready || !api || interior) return;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => api.rotate(-0.35),
      ArrowRight: () => api.rotate(0.35),
      "+": () => api.zoom(1),
      "=": () => api.zoom(1),
      "-": () => api.zoom(-1),
      Home: () => api.reset(),
      "0": () => api.reset(),
    };
    const action = actions[e.key];
    if (!action) return;
    e.preventDefault();
    setInteracted(true);
    action();
  };

  return (
    <div
      ref={containerRef}
      role="group"
      aria-roledescription={t("roleDescription")}
      aria-label={t("label", { name: vehicle.name, color: color.name })}
      tabIndex={ready && !interior ? 0 : -1}
      onKeyDown={onKeyDown}
      onPointerDown={() => ready && setInteracted(true)}
      className={cn(
        "relative isolate overflow-hidden rounded-sm bg-gradient-to-b from-white to-surface outline-none focus-visible:ring-2 focus-visible:ring-brand",
        className ?? "aspect-[4/3] sm:aspect-[16/10]",
      )}
    >
      {/* Ảnh đúng màu: placeholder lúc tải, ảnh chính khi không dùng 3D */}
      <Image
        key={color.image}
        src={color.image}
        alt={t("imageAlt", { name: vehicle.name, color: color.name })}
        fill
        priority={priority}
        sizes={sizes}
        className={cn(
          "object-contain p-[6%] transition-opacity duration-700",
          ready ? "opacity-0" : "opacity-100",
        )}
      />

      {showScene && (
        <SceneErrorBoundary onError={handleError}>
          <div
            className={cn(
              "absolute inset-0 transition-opacity duration-700",
              ready ? "opacity-100" : "opacity-0",
            )}
            // Kéo trong viewer là xoay xe, không cuộn/zoom trang
            style={{ touchAction: "none" }}
          >
            <VehicleScene
              vehicle={vehicle}
              color={color}
              autoRotate={autoRotate && !interacted}
              active={onScreen && tabVisible && !interior}
              activeHotspot={activeHotspot}
              hotspotEls={hotspotEls}
              showHotspots={ready && !interior}
              onSelectHotspot={handleSelectHotspot}
              reducedMotion={reducedMotion}
              apiRef={apiRef}
              onProgress={handleProgress}
              onReady={handleReady}
            />
          </div>
        </SceneErrorBoundary>
      )}

      {mode === "loading" && (
        <div className="absolute inset-x-0 bottom-0 p-4" role="status" aria-live="polite">
          <p className="mb-2 text-sm text-muted">
            {t("loading")} {progress > 0 && `${Math.round(progress)}%`}
          </p>
          <div className="h-1 overflow-hidden rounded-full bg-line">
            <div
              className={cn(
                "h-full rounded-full bg-brand transition-[width] duration-300",
                progress === 0 && "w-1/4 animate-pulse",
              )}
              style={progress > 0 ? { width: `${progress}%` } : undefined}
            />
          </div>
        </div>
      )}

      {mode === "optin" && (
        <div className="absolute inset-x-0 bottom-0 flex justify-center p-4">
          <button
            type="button"
            onClick={() => setStarted(true)}
            className="inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-medium text-ink shadow-md ring-1 ring-line hover:ring-ink"
          >
            <Box className="size-4" aria-hidden />
            {t("optin")}
          </button>
        </div>
      )}

      {(mode === "fallback" || mode === "error") && (
        <p className="absolute inset-x-0 bottom-0 p-3 text-center text-xs text-muted" role="status">
          {t(mode === "error" ? "error" : "fallback")}
        </p>
      )}

      {ready && !interior && vehicle.hotspots.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {vehicle.hotspots.map((h) => {
            const selected = h.id === activeHotspot;
            return (
              <button
                key={h.id}
                ref={(el) => {
                  if (el) hotspotEls.current.set(h.id, el);
                  else hotspotEls.current.delete(h.id);
                }}
                type="button"
                aria-label={hotspotLabels[h.id]}
                aria-pressed={selected}
                title={hotspotLabels[h.id]}
                onClick={() => handleSelectHotspot(selected ? null : h.id)}
                // Ẩn tới khi cảnh đặt vị trí lần đầu; sau đó cảnh tự bật/tắt theo hướng camera
                data-hidden="true"
                className="group pointer-events-auto absolute top-0 left-0 -mt-5.5 -ml-5.5 grid size-11 place-items-center rounded-full transition-opacity duration-300 outline-none data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0"
              >
                {/* Vòng lan toả nhẹ thu hút mắt; tắt khi người dùng giảm chuyển động */}
                {!selected && (
                  <span className="absolute size-6 animate-ping rounded-full bg-white/70 motion-reduce:hidden" />
                )}
                <span
                  className={cn(
                    "relative grid size-6 place-items-center rounded-full border-2 border-white shadow-md transition-transform",
                    "group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-brand group-focus-visible:ring-offset-2",
                    selected ? "scale-110 bg-brand" : "bg-ink/70",
                  )}
                >
                  <span className="size-1.5 rounded-full bg-white" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {ready && active && !interior && (
        <div
          role="dialog"
          aria-label={hotspotLabels[active.id]}
          className="absolute inset-x-3 bottom-17 z-30 rounded-sm bg-white/95 p-4 pr-12 shadow-lg ring-1 ring-line backdrop-blur-sm sm:right-auto sm:bottom-12 sm:left-3 sm:max-w-xs"
        >
          <p className="text-sm font-semibold text-ink">{hotspotLabels[active.id]}</p>
          <p className="mt-1 text-sm text-body">
            {t(`hotspots.${vehicle.slug}.${active.id}.description` as never)}
          </p>
          <button
            type="button"
            aria-label={t("closeHotspot")}
            title={t("closeHotspot")}
            onClick={() => setActiveHotspot(null)}
            className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-full text-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {interior && (
        <InteriorGallery
          vehicleSlug={vehicle.slug}
          vehicleName={vehicle.name}
          shots={vehicle.interior}
          sizes={sizes}
        />
      )}

      {hasInterior && (
        <div
          role="radiogroup"
          aria-label={t("viewMode")}
          className="absolute top-3 right-3 z-30 flex rounded-full bg-white/95 p-1 text-sm shadow-sm ring-1 ring-line"
        >
          {(["exterior", "interior"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={view === v}
              onClick={() => {
                setView(v);
                setActiveHotspot(null);
              }}
              className="min-h-9 rounded-full px-3.5 font-medium text-body transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none aria-checked:bg-ink aria-checked:text-white"
            >
              {t(v === "exterior" ? "modeExterior" : "modeInterior")}
            </button>
          ))}
        </div>
      )}

      {ready && !interior && (
        <>
          <p
            className={cn(
              "pointer-events-none absolute bottom-15 left-1/2 inline-flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] text-body shadow-sm transition-opacity duration-500 sm:top-3 sm:bottom-auto sm:text-xs",
              interacted ? "opacity-0" : "opacity-100",
            )}
          >
            <Hand className="size-3.5" aria-hidden />
            {vehicle.hotspots.length > 0 ? t("hintHotspots") : t("hint")}
          </p>

          <div className="absolute right-3 bottom-3 flex gap-1.5">
            <ControlButton label={t("zoomOut")} onClick={() => apiRef.current?.zoom(-1)}>
              <ZoomOut />
            </ControlButton>
            <ControlButton label={t("zoomIn")} onClick={() => apiRef.current?.zoom(1)}>
              <ZoomIn />
            </ControlButton>
            <ControlButton label={t("reset")} onClick={() => apiRef.current?.reset()}>
              <RotateCcw />
            </ControlButton>
            {!reducedMotion && (
              <ControlButton
                label={autoRotate && !interacted ? t("pause") : t("play")}
                pressed={autoRotate && !interacted}
                onClick={() => {
                  const next = !(autoRotate && !interacted);
                  setAutoRotate(next);
                  setInteracted(!next);
                }}
              >
                {autoRotate && !interacted ? <Pause /> : <Play />}
              </ControlButton>
            )}
          </div>
        </>
      )}

      {/* Ẩn khi đang tải (thanh tiến độ nằm cùng chỗ); chừa chỗ cho cụm nút điều khiển bên phải */}
      {!interior &&
        mode !== "loading" &&
        (vehicle.credit ? (
          <a
            href={vehicle.credit.url}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] text-[0.6875rem] leading-snug text-subtle hover:text-ink hover:underline sm:top-auto sm:bottom-3 sm:max-w-[calc(100%-13rem)]"
          >
            {t("credit", { author: vehicle.credit.author })}
          </a>
        ) : (
          // Model tự dựng bằng code (scripts/build-car-models.mjs): ghi rõ là mô hình minh hoạ
          <span className="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] text-[0.6875rem] leading-snug text-subtle sm:top-auto sm:bottom-3 sm:max-w-[calc(100%-13rem)]">
            {t("selfBuilt")}
          </span>
        ))}
    </div>
  );
}

function ControlButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full bg-white/95 text-ink shadow-sm ring-1 ring-line transition-colors hover:ring-ink focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none [&_svg]:size-5"
    >
      {children}
    </button>
  );
}

/** Lỗi trong cảnh 3D (WebGL mất ngữ cảnh, tải model hỏng) không làm sập trang: quay về ảnh. */
class SceneErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("[VehicleViewer]", error);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const noopSubscribe = () => () => {};

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}
const getTabVisible = () => document.visibilityState === "visible";

type Capability = "full" | "limited" | "none";
let cachedCapability: Capability | undefined;

/**
 * full: tải 3D tự động · limited: chờ người dùng bấm · none: chỉ dùng ảnh.
 * Đo một lần rồi giữ lại (useSyncExternalStore cần giá trị ổn định giữa các lần gọi).
 */
function detectCapability(): Capability {
  cachedCapability ??= measureCapability();
  return cachedCapability;
}

function measureCapability(): Capability {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return "none";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return "none";
  }
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  const lowEnd =
    nav.connection?.saveData === true ||
    (nav.hardwareConcurrency ?? 8) <= 2 ||
    (nav.deviceMemory ?? 8) <= 2;
  return lowEnd ? "limited" : "full";
}
