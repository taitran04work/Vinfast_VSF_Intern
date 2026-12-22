import Image from "next/image";
import { vehicles3D } from "@/data/vehicles-3d";
import { cn } from "@/lib/utils";
import { VehicleViewer } from "./vehicle-viewer";

/**
 * Xe ở đầu trang chi tiết: model 3D nếu xe đã có, không thì ảnh. Bỏ hotspot và chế độ nội thất cho gọn,
 * hai phần đó nằm ở mục Màu sắc cùng ô chọn màu.
 */
export function HeroVehicle({
  slug,
  image,
  alt,
  sizes,
  className,
  imageClassName,
}: {
  slug: string;
  image: string | null;
  alt: string;
  sizes: string;
  /** Kích thước khung, dùng chung cho 3D và ảnh */
  className: string;
  imageClassName?: string;
}) {
  const vehicle = vehicles3D[slug];
  if (vehicle) {
    return (
      <VehicleViewer
        vehicle={{ ...vehicle, hotspots: [], interior: [] }}
        colorId={vehicle.colors[0]!.id}
        priority
        sizes={sizes}
        // Nền trong suốt để hoà vào nền hero
        className={cn(className, "bg-none")}
      />
    );
  }
  return (
    <div className={cn("relative", className)}>
      {image && (
        <Image
          src={image}
          alt={alt}
          fill
          priority
          sizes={sizes}
          className={cn("object-contain", imageClassName)}
        />
      )}
    </div>
  );
}
