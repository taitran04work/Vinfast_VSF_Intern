"use client";

import { createContext, useContext } from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * 3 kiểu tab trên site gốc:
 * - underline: "Dòng xe cá nhân / Dòng xe dịch vụ", "Kích thước / Pin & Sạc"
 * - pill:      "Ngoại thất / Nội thất"
 * - text:      "Xe cá nhân / Xe dịch vụ" trên trang chủ (chữ đậm khi chọn)
 */
type TabsVariant = "underline" | "pill" | "text";
const VariantCtx = createContext<TabsVariant>("underline");

export function Tabs({
  variant = "underline",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root> & { variant?: TabsVariant }) {
  return (
    <VariantCtx.Provider value={variant}>
      <TabsPrimitive.Root {...props} />
    </VariantCtx.Provider>
  );
}

const listStyles: Record<TabsVariant, string> = {
  underline: "flex border-b border-line",
  pill: "inline-flex gap-1 rounded-full border border-line bg-white p-1",
  text: "flex gap-8",
};

const triggerStyles: Record<TabsVariant, string> = {
  underline:
    "relative flex-1 px-4 py-3 text-base text-muted transition-colors hover:text-ink data-[state=active]:text-brand after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-brand after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100",
  pill: "rounded-full px-5 py-1.5 text-sm text-body transition-colors hover:text-ink data-[state=active]:bg-white data-[state=active]:text-brand data-[state=active]:ring-1 data-[state=active]:ring-brand",
  text: "text-lg text-muted transition-colors hover:text-ink data-[state=active]:font-semibold data-[state=active]:text-ink",
};

export function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  const variant = useContext(VariantCtx);
  return <TabsPrimitive.List className={cn(listStyles[variant], className)} {...props} />;
}

export function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const variant = useContext(VariantCtx);
  return <TabsPrimitive.Trigger className={cn(triggerStyles[variant], className)} {...props} />;
}

export function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      className={cn("pt-6 focus-visible:outline-none", className)}
      {...props}
    />
  );
}
