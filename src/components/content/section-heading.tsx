import { ShieldCheck } from "lucide-react";

/** Tiêu đề section trang nội dung: icon khiên + chữ mảnh như site gốc. `id` là đích của mục lục. */
export function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="mt-16 mb-5 flex items-center gap-4 text-[1.75rem] leading-tight font-light text-ink first:mt-0 md:text-[2rem]"
    >
      <ShieldCheck aria-hidden className="size-9 shrink-0 stroke-[1.25] text-ink" />
      {children}
    </h2>
  );
}
