"use client";

import { useState } from "react";
import { LocationMap, useMapLabels } from "./lazy-map";
import type { MapLocation } from "./types";

const ALL = { kind: "all" } as const;

/** Bản đồ chỉ để xem (không bộ lọc): mọi địa điểm, gom cụm, bấm pin mở popup. */
export function NetworkMapView({ locations }: { locations: MapLocation[] }) {
  const labels = useMapLabels();
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div className="relative isolate h-[22rem] overflow-hidden rounded-sm border border-line sm:h-[28rem]">
      <LocationMap
        items={locations}
        selected={selected}
        onSelect={setSelected}
        focus={ALL}
        focusKey={0}
        user={null}
        visible
        labels={labels}
        scrollWheelZoom={false}
      />
    </div>
  );
}
