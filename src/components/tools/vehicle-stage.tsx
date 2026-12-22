"use client";

import Image from "next/image";
import { VehicleViewer } from "@/components/three/vehicle-viewer";
import { vehicles3D } from "@/data/vehicles-3d";
import type { CatalogVehicle } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

const SIZES = "(min-width: 1024px) 55vw, 100vw";
const FRAME = "relative aspect-[4/3] overflow-hidden rounded-lg sm:aspect-[16/9]";

/** Xe đang dự toán: mô hình 3D theo màu đang chọn; xe chưa có model thì hiện ảnh. Đặt `key` theo xe. */
export function VehicleStage({ model, colorId }: { model: CatalogVehicle; colorId: string }) {
  const vehicle = vehicles3D[model.slug];
  return (
    <div data-motion-skip>
      {vehicle ? (
        <VehicleViewer
          vehicle={vehicle}
          colorId={colorId}
          priority
          sizes={SIZES}
          className={FRAME}
        />
      ) : (
        <div className={cn(FRAME, "bg-gradient-to-b from-surface-2 to-surface")}>
          {model.image && (
            <Image
              src={model.image}
              alt={model.name}
              fill
              sizes={SIZES}
              className="object-contain p-[5%]"
            />
          )}
        </div>
      )}
    </div>
  );
}
