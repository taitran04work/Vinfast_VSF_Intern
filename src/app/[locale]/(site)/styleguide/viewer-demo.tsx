"use client";

import { useState } from "react";
import { SwatchGroup } from "@/components/ui/swatch";
import { VehicleViewer } from "@/components/three/vehicle-viewer";
import { vehicles3D } from "@/data/vehicles-3d";

const slugs = Object.keys(vehicles3D);

/** Demo T-12: VehicleViewer + ô chọn màu, giống cách trang chi tiết xe (T-14) sẽ ghép. */
export function ViewerDemo() {
  const [slug, setSlug] = useState(slugs[0]!);
  const vehicle = vehicles3D[slug]!;
  const [colorId, setColorId] = useState(vehicle.colors[0]!.id);
  const color = vehicle.colors.find((c) => c.id === colorId) ?? vehicle.colors[0]!;

  return (
    <div className="space-y-4">
      <div className="flex gap-2" role="tablist" aria-label="Chọn xe">
        {slugs.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={s === slug}
            onClick={() => {
              setSlug(s);
              setColorId(vehicles3D[s]!.colors[0]!.id);
            }}
            className="rounded-full border border-line px-4 py-1.5 text-sm aria-selected:border-ink aria-selected:bg-ink aria-selected:text-white"
          >
            {vehicles3D[s]!.name}
          </button>
        ))}
      </div>

      <VehicleViewer key={slug} vehicle={vehicle} colorId={colorId} />

      <div className="flex flex-wrap items-center gap-4">
        <SwatchGroup
          options={vehicle.colors.map((c) => ({ value: c.id, name: c.name, color: c.swatch }))}
          value={colorId}
          onValueChange={setColorId}
          shape="round"
          label="Màu ngoại thất"
        />
        <p className="text-sm text-body">{color.name}</p>
      </div>
    </div>
  );
}
