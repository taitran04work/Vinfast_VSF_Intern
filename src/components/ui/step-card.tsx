import { cn } from "@/lib/utils";

/** Khối đánh số cho form và công cụ nhiều phần: số thứ tự, tiêu đề, nội dung. */
export function StepCard({
  step,
  title,
  id,
  className,
  children,
}: {
  step: number;
  title: string;
  /** id của tiêu đề, để nhóm lựa chọn bên trong trỏ aria-labelledby tới */
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn("rounded-lg border border-line bg-white p-4 sm:p-6", className)}
    >
      <div className="mb-5 flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-semibold text-brand-active"
        >
          {step}
        </span>
        <h2 id={id} className="text-xl font-semibold text-ink">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}
