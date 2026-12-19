import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Báo cho tailwind-merge biết các cỡ chữ tuỳ chỉnh trong globals.css,
// để `text-display` không bị nhầm là màu chữ và bị gộp sai với `text-ink`.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "hero", "title", "lead"] }],
    },
  },
});

/** Gộp className, class sau ghi đè class trước khi trùng thuộc tính Tailwind. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
