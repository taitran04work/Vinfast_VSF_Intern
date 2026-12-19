"use client";

import {
  Checkbox as CheckboxPrimitive,
  RadioGroup as RadioPrimitive,
  Switch as SwitchPrimitive,
} from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        "peer grid size-5 shrink-0 place-items-center rounded-xs border border-line-strong bg-white transition-colors aria-invalid:border-danger data-[state=checked]:border-brand data-[state=checked]:bg-brand",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator>
        <Check className="size-3.5 text-white" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

/** Checkbox kèm nhãn, nhãn có thể chứa link (vd. điều khoản dữ liệu cá nhân). */
export function CheckboxField({
  id,
  label,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root> & { id: string; label: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Checkbox id={id} className="mt-0.5" {...props} />
      <label htmlFor={id} className="text-sm leading-relaxed text-body">
        {label}
      </label>
    </div>
  );
}

export const RadioGroup = ({
  className,
  ...props
}: React.ComponentProps<typeof RadioPrimitive.Root>) => (
  <RadioPrimitive.Root className={cn("grid gap-3", className)} {...props} />
);

export function RadioItem({
  className,
  ...props
}: React.ComponentProps<typeof RadioPrimitive.Item>) {
  return (
    <RadioPrimitive.Item
      className={cn(
        "grid size-5 shrink-0 place-items-center rounded-full border border-line-strong bg-white data-[state=checked]:border-brand",
        className,
      )}
      {...props}
    >
      <RadioPrimitive.Indicator className="size-2.5 rounded-full bg-brand" />
    </RadioPrimitive.Item>
  );
}

/**
 * Radio dạng thẻ: dùng cho chọn phiên bản xe ("VF 8 Plus – Chỉ từ …").
 * Cả thẻ bấm được, viền xanh khi chọn.
 */
export function RadioCard({
  className,
  children,
  ...props
}: React.ComponentProps<typeof RadioPrimitive.Item>) {
  return (
    <RadioPrimitive.Item
      className={cn(
        "group flex w-full items-center gap-3 rounded-sm border border-line bg-white p-4 text-left transition-colors hover:border-line-strong disabled:opacity-50 data-[state=checked]:border-brand data-[state=checked]:bg-brand-50/40",
        className,
      )}
      {...props}
    >
      <span className="grid size-5 shrink-0 place-items-center rounded-full border border-line-strong group-data-[state=checked]:border-brand">
        <span className="size-2.5 rounded-full bg-brand opacity-0 group-data-[state=checked]:opacity-100" />
      </span>
      <span className="flex-1">{children}</span>
    </RadioPrimitive.Item>
  );
}

/** Công tắc bật/tắt: "Chương trình ưu đãi". */
export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-line-strong transition-colors data-[state=checked]:bg-brand",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
    </SwitchPrimitive.Root>
  );
}
