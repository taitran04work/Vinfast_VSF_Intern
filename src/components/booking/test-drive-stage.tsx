"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { VehicleViewer } from "@/components/three/vehicle-viewer";
import { SwatchGroup } from "@/components/ui/swatch";
import { vehicles3D } from "@/data/vehicles-3d";
import type { TestDriveModel } from "./model-combobox";

const SIZES = "(min-width: 1024px) 55vw, 100vw";

/**
 * Xe đang chọn ở trang lái thử: mô hình 3D xoay và đổi màu được; xe chưa có model thì hiện ảnh.
 * Màu chỉ để xem, không gửi theo đăng ký. Nơi dùng đặt `key` theo xe để trạng thái bắt đầu lại.
 */
export function TestDriveStage({ model }: { model: TestDriveModel }) {
  const t = useTranslations("Booking.testDrive");
  const vehicle = vehicles3D[model.slug];
  const [color, setColor] = useState(vehicle?.colors[0]?.id ?? "");

  if (!vehicle) {
    return (
      <div className="relative aspect-[4/3] rounded-lg bg-gradient-to-b from-white to-surface sm:aspect-[16/10]">
        {model.image && (
          <Image
            src={model.image}
            alt={model.name}
            fill
            priority
            sizes={SIZES}
            className="object-contain p-[6%]"
          />
        )}
      </div>
    );
  }
  return (
    <div>
      <VehicleViewer
        vehicle={vehicle}
        colorId={color}
        priority
        sizes={SIZES}
        className="aspect-[4/3] rounded-lg sm:aspect-[16/10]"
      />
      <SwatchGroup
        shape="round"
        label={t("viewColor")}
        value={color}
        onValueChange={setColor}
        options={vehicle.colors.map((c) => ({ value: c.id, name: c.name, color: c.swatch }))}
        className="mt-4 justify-center"
      />
    </div>
  );
}
