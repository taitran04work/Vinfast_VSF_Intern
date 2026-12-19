import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepperProps {
  steps: string[];
  /** Bước hiện tại, đếm từ 0 */
  current: number;
  className?: string;
}

/** Thanh bước của luồng đặt cọc: Lựa chọn xe → Nhập thông tin → Đặt cọc xe (F-20). */
export function Stepper({ steps, current, className }: StepperProps) {
  return (
    <ol className={cn("flex items-center gap-2", className)} aria-label="Tiến trình">
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li
            key={label}
            className="flex flex-1 items-center gap-2"
            aria-current={state === "current" ? "step" : undefined}
          >
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold",
                state === "done" && "bg-brand text-white",
                state === "current" && "bg-brand text-white",
                state === "todo" && "border border-line-strong text-muted",
              )}
            >
              {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
            </span>
            <span
              className={cn(
                "text-sm whitespace-nowrap",
                state === "todo" ? "text-muted" : "font-medium text-ink",
              )}
            >
              {label}
            </span>
            {i < steps.length - 1 && (
              <span
                className={cn("h-px flex-1", i < current ? "bg-brand" : "bg-line")}
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
