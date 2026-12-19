import { Mulish } from "next/font/google";

// Font của site gốc; subset "vietnamese" để hiển thị đủ dấu tiếng Việt
export const mulish = Mulish({
  subsets: ["latin", "vietnamese"],
  variable: "--font-mulish",
  display: "swap",
});
