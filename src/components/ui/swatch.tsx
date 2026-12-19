"use client";

import { RadioGroup as RadioPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

export interface SwatchOption {
  value: string;
  name: string;
  /** Màu đơn (#hex) hoặc CSS background (gradient cho màu 2 tông) */
  color: string;
  disabled?: boolean;
}

interface SwatchGroupProps {
  options: SwatchOption[];
  value: string;
  onValueChange: (value: string) => void;
  /** square: ô vuông như trang đặt cọc · round: chấm tròn như trang xe */
  shape?: "square" | "round";
  label?: string;
  className?: string;
}

/** Chọn màu ngoại thất/nội thất. Điều khiển bằng mũi tên trên bàn phím. */
export function SwatchGroup({
  options,
  value,
  onValueChange,
  shape = "square",
  label = "Chọn màu",
  className,
}: SwatchGroupProps) {
  return (
    <RadioPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      aria-label={label}
      className={cn("flex flex-wrap gap-3", className)}
    >
      {options.map((o) => (
        <RadioPrimitive.Item
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          title={o.name}
          aria-label={o.name}
          className={cn(
            "p-0.5 ring-offset-2 transition-shadow hover:ring-1 hover:ring-line-strong disabled:opacity-40 data-[state=checked]:ring-2 data-[state=checked]:ring-brand",
            shape === "square" ? "size-12 rounded-sm" : "size-9 rounded-full",
          )}
        >
          <span
            className={cn(
              "block size-full border border-black/10",
              shape === "square" ? "rounded-xs" : "rounded-full",
            )}
            style={{ background: o.color }}
          />
        </RadioPrimitive.Item>
      ))}
    </RadioPrimitive.Root>
  );
}
