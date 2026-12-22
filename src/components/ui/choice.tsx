"use client";

import { RadioGroup as RadioPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/** Nhóm nút chọn một, điều khiển bằng mũi tên trên bàn phím. Lưới / hàng do `className` quyết định. */
export function ChoiceGroup({
  className,
  ...props
}: React.ComponentProps<typeof RadioPrimitive.Root>) {
  return <RadioPrimitive.Root className={cn("flex flex-wrap gap-2", className)} {...props} />;
}

/** Một lựa chọn dạng nút: khung giờ, kỳ hạn vay, ngày. Vùng bấm cao tối thiểu 44px. */
export function ChoiceItem({
  className,
  ...props
}: React.ComponentProps<typeof RadioPrimitive.Item>) {
  return (
    <RadioPrimitive.Item
      className={cn(
        "min-h-11 rounded-sm border border-line-strong bg-white px-4 py-2 text-sm text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-surface disabled:text-subtle disabled:line-through data-[state=checked]:border-brand data-[state=checked]:bg-brand-50 data-[state=checked]:font-semibold data-[state=checked]:text-brand-active",
        className,
      )}
      {...props}
    />
  );
}
