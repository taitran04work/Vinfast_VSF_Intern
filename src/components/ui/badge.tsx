import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Nhãn trạng thái: đơn hàng (paid/pending/failed), "Mới", "Bán chạy". */
const badgeVariants = cva(
  "inline-flex items-center rounded-xs px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-surface text-body",
        brand: "bg-brand-50 text-brand",
        success: "bg-success/10 text-success",
        warning: "bg-warning/15 text-[#b45309]",
        danger: "bg-danger/10 text-danger",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
