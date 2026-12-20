"use client";

/**
 * Chế độ Nội thất của VehicleViewer (SPEC F-30, T-13). Model 3D hiện có không dựng khoang lái nên
 * dùng ảnh nội thất: kéo ngang (chuột, vuốt) hoặc phím mũi tên để lia ảnh như ảnh toàn cảnh, nút
 * trước/sau và dải ảnh nhỏ để đổi ảnh.
 */
import { useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InteriorShot } from "@/data/vehicles-3d";

interface InteriorGalleryProps {
  vehicleSlug: string;
  vehicleName: string;
  shots: InteriorShot[];
  sizes: string;
}

export function InteriorGallery({ vehicleSlug, vehicleName, shots, sizes }: InteriorGalleryProps) {
  const t = useTranslations("Viewer");
  const [index, setIndex] = useState(0);
  /** Vị trí lia ngang của ảnh, 0–100 (%), 50 là giữa */
  const [pan, setPan] = useState(50);
  const drag = useRef<{ x: number; pan: number } | null>(null);

  const shot = shots[index] ?? shots[0];
  if (!shot) return null;
  const caption = t(`interiorShots.${vehicleSlug}.${shot.id}` as never);

  const go = (step: number) => {
    setIndex((i) => (i + step + shots.length) % shots.length);
    setPan(50);
  };

  return (
    <div className="absolute inset-0 bg-ink">
      <div
        className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
        tabIndex={0}
        role="img"
        aria-roledescription={t("interiorRole")}
        aria-label={t("interiorAlt", { name: vehicleName, caption })}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, pan };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const width = e.currentTarget.clientWidth || 1;
          // Kéo sang phải thì nhìn sang trái (giống quay đầu nhìn trong xe)
          const next = drag.current.pan - ((e.clientX - drag.current.x) / width) * 100;
          setPan(Math.min(100, Math.max(0, next)));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          e.stopPropagation();
          setPan((p) => Math.min(100, Math.max(0, p + (e.key === "ArrowLeft" ? -10 : 10))));
        }}
      >
        <Image
          key={shot.image}
          src={shot.image}
          alt=""
          fill
          sizes={sizes}
          draggable={false}
          className="object-cover"
          style={{ objectPosition: `${pan}% 50%` }}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-12 pr-28 text-white">
        <p className="text-sm font-medium" aria-live="polite">
          {caption}
        </p>
        {shots.length > 1 && (
          <p className="text-xs text-white/70">
            {index + 1} / {shots.length}
          </p>
        )}
      </div>

      {shots.length > 1 && (
        <>
          <NavButton side="left" label={t("prevShot")} onClick={() => go(-1)} />
          <NavButton side="right" label={t("nextShot")} onClick={() => go(1)} />
        </>
      )}
    </div>
  );
}

function NavButton({
  side,
  label,
  onClick,
}: {
  side: "left" | "right";
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
        side === "left" ? "left-3" : "right-3",
      )}
    >
      {side === "left" ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
    </button>
  );
}
