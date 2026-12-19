import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full rounded-sm border border-line bg-white px-4 text-sm text-ink transition-colors placeholder:text-subtle hover:border-line-strong focus:border-brand focus:outline-none disabled:cursor-not-allowed disabled:bg-surface disabled:text-subtle aria-invalid:border-danger";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(fieldBase, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(fieldBase, "min-h-28 py-3", className)} {...props} />;
}

/**
 * Select dùng thẻ <select> gốc: site gốc cũng vậy, và trên mobile
 * sẽ mở bộ chọn của hệ điều hành (dễ dùng hơn dropdown tự vẽ).
 */
export function NativeSelect({
  className,
  placeholder,
  children,
  ...props
}: React.ComponentProps<"select"> & { placeholder?: string }) {
  return (
    <div className="relative">
      <select
        className={cn(fieldBase, "h-12 appearance-none pr-10", className)}
        defaultValue={props.value === undefined && placeholder ? "" : undefined}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </div>
  );
}
