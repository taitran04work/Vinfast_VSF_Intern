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
 * T-13 bổ sung hotspot và chế độ nội thất.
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
import { Box, Hand, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Vehicle3D } from "@/data/vehicles-3d";
import type { ViewerApi } from "./vehicle-scene";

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

  const showScene = mode === "loading" || mode === "ready";
  const ready = mode === "ready";

  const onKeyDown = (e: React.KeyboardEvent) => {
    const api = apiRef.current;
    if (!ready || !api) return;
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
      tabIndex={ready ? 0 : -1}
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
              active={onScreen && tabVisible}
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

      {ready && (
        <>
          <p
            className={cn(
              "pointer-events-none absolute bottom-17 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs text-body shadow-sm transition-opacity duration-500 sm:top-3 sm:bottom-auto",
              interacted ? "opacity-0" : "opacity-100",
            )}
          >
            <Hand className="size-3.5" aria-hidden />
            {t("hint")}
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

      <a
        href={vehicle.credit.url}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute top-3 left-3 text-[0.6875rem] text-subtle hover:text-ink hover:underline sm:top-auto sm:bottom-3"
      >
        {t("credit", { author: vehicle.credit.author })}
      </a>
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
