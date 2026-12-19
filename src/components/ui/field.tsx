import { cn } from "@/lib/utils";

interface FieldProps {
  label?: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

/** Bọc một ô nhập: nhãn, dấu * bắt buộc, gợi ý và thông báo lỗi. */
export function Field({ label, htmlFor, required, hint, error, className, children }: FieldProps) {
  const msgId = htmlFor ? `${htmlFor}-msg` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </label>
      )}
      {children}
      {(error || hint) && (
        <p
          id={msgId}
          className={cn("text-xs", error ? "text-danger" : "text-muted")}
          role={error ? "alert" : undefined}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}
