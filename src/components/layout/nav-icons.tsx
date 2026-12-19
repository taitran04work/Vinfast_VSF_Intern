import { ArrowLeftRight, Calculator, CarFront, Gauge, Receipt } from "lucide-react";
import type { ToolIcon } from "@/config/navigation";

/** Icon cho link công cụ trong mega menu. Icon chỉ trang trí, nhãn chữ luôn đi kèm. */
export const toolIcons: Record<ToolIcon, typeof CarFront> = {
  compare: ArrowLeftRight,
  testDrive: CarFront,
  rollingCost: Receipt,
  installment: Calculator,
  usageCost: Gauge,
};
