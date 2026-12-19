import Image from "next/image";
import { Bike, Car } from "lucide-react";
import { cn } from "@/lib/utils";

interface VehicleThumbProps {
  image?: string;
  alt: string;
  kind: "car" | "scooter";
  className?: string;
}

/**
 * Ảnh xe trong mega menu. Khung tỉ lệ cố định để không giật layout (CLS) khi ảnh tải.
 * Chưa có ảnh (trước T-11) thì hiện khung xám với icon.
 */
export function VehicleThumb({ image, alt, kind, className }: VehicleThumbProps) {
  const Icon = kind === "car" ? Car : Bike;
  return (
    <div
      className={cn(
        "relative aspect-[16/9] w-full overflow-hidden rounded-sm bg-surface-2",
        className,
      )}
    >
      {image ? (
        <Image src={image} alt={alt} fill sizes="240px" className="object-contain" />
      ) : (
        <div className="grid size-full place-items-center text-line-strong">
          <Icon className="size-10" strokeWidth={1.25} aria-hidden />
        </div>
      )}
    </div>
  );
}

/** Nhãn nhỏ dạng chip: "5 chỗ", "Xe gia đình" */
export function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs whitespace-nowrap text-body">
      {children}
    </span>
  );
}
