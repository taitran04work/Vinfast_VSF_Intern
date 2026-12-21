import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Mục thu gọn dùng trong MDX (FAQ, điều khoản, chi tiết chính sách). Dùng <details> gốc của trình duyệt:
 * chạy không cần JS, bàn phím có sẵn, Ctrl+F tự mở mục chứa chữ cần tìm. Có `id` thì mở được bằng
 * #id hoặc ?collapseId=id (xem HashOpener).
 */
export function Collapse({
  id,
  title,
  variant = "default",
  children,
}: {
  id?: string;
  title: string;
  variant?: "default" | "legal";
  children: React.ReactNode;
}) {
  const legal = variant === "legal";
  return (
    <details
      id={id}
      className={cn(
        "group",
        legal
          ? "border border-line bg-white open:shadow-sm"
          : "mt-3 rounded-lg border border-line bg-white px-5 transition-shadow open:shadow-[0_12px_32px_-20px_rgba(0,0,0,0.3)] md:px-6",
      )}
    >
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center justify-between gap-4 text-left text-ink transition-colors hover:text-brand [&::-webkit-details-marker]:hidden",
          legal
            ? "px-4 py-3 text-xs font-semibold tracking-wider uppercase md:px-5"
            : "py-4 text-base font-semibold md:text-lg",
        )}
      >
        {title}
        <ChevronDown
          aria-hidden
          className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div
        className={cn(
          "pb-5 text-body",
          legal ? "border-t border-line px-4 pt-4 md:px-5" : "-mt-1 text-[0.9375rem]",
        )}
      >
        {children}
      </div>
    </details>
  );
}

/** Khung ghi chú (vd. "Bản tóm tắt minh hoạ") */
export function Note({ children }: { children: React.ReactNode }) {
  return (
    <aside className="mt-6 rounded-sm border-l-4 border-brand bg-brand-50 px-4 py-3 text-sm text-body [&>p]:mt-0">
      {children}
    </aside>
  );
}
