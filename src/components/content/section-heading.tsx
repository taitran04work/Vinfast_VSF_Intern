import { sectionScroll } from "@/components/listing/constants";
import { cn } from "@/lib/utils";

/**
 * Tiêu đề section trang nội dung: vạch xanh ngắn + chữ mảnh cỡ lớn. `id` là đích của thanh mục dính
 * (scroll-margin để không bị header + thanh mục che).
 */
export function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className={cn(
        "mt-20 mb-6 text-[1.75rem] leading-tight font-light tracking-[-0.02em] text-ink first:mt-0 md:text-[2.25rem]",
        "before:mb-4 before:block before:h-0.5 before:w-10 before:bg-brand",
        sectionScroll,
      )}
    >
      {children}
    </h2>
  );
}
