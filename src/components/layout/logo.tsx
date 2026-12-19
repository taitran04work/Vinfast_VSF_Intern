import { cn } from "@/lib/utils";

/**
 * Logo tạm (chữ V + VINFAST) cho bản clone thực tập.
 * Thay bằng file SVG logo chính thức khi có asset ở T-11 (public/images/brand/logo.svg).
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-ink", className)}>
      <svg viewBox="0 0 32 24" className="h-5 w-auto" aria-hidden fill="none">
        <path d="M2 2 L16 22 L30 2" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        <path d="M9 2 L16 12 L23 2" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <span className="text-[15px] font-extrabold tracking-[0.25em]">VINFAST</span>
    </span>
  );
}
