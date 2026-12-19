import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-sm font-medium whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** Nút xanh: "Đặt cọc ngay", "Đăng ký lái thử" */
        primary: "bg-brand text-white hover:bg-brand-hover active:bg-brand-active",
        /** Viền xanh, nền trắng */
        outline: "border border-brand bg-white text-brand hover:bg-brand-50 active:bg-brand-100",
        /** Viền xám, chữ đen: nút phụ trên nền trắng */
        secondary: "border border-line bg-white text-ink hover:border-ink",
        /** Nền tối: nút trên ảnh sáng */
        dark: "bg-ink text-white hover:bg-black/80",
        /** Nút trắng trên ảnh/nền tối */
        light: "bg-white text-ink hover:bg-white/85",
        /** Dạng link: "Tải Brochure", "Xem chi tiết" */
        link: "h-auto px-0 text-ink underline-offset-4 hover:text-brand hover:underline",
        ghost: "text-ink hover:bg-surface",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        md: "h-12 px-6 text-base",
        lg: "h-14 px-8 text-lg",
        icon: "size-10 p-0",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  /** Render phần tử con (vd. <Link>) thay cho <button>, giữ nguyên style */
  asChild?: boolean;
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  block,
  asChild,
  loading,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Loader2 className="animate-spin" aria-hidden />}
          {children}
        </>
      )}
    </Comp>
  );
}
