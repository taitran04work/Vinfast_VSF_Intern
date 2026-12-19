"use client";

import { Toaster as Sonner } from "sonner";

/** Đặt 1 lần trong root layout. Gọi `toast.success("…")` từ "sonner" ở bất cứ đâu. */
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      richColors
      closeButton
      toastOptions={{ classNames: { toast: "font-sans rounded-sm" } }}
    />
  );
}

export { toast } from "sonner";
