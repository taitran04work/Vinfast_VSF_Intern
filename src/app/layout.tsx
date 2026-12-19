import type { Metadata } from "next";
import { Mulish } from "next/font/google";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

// Font của site gốc; subset "vietnamese" để hiển thị đủ dấu tiếng Việt
const mulish = Mulish({
  subsets: ["latin", "vietnamese"],
  variable: "--font-mulish",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VinFast Web Clone 3D",
  description: "Dự án thực tập — không phải website chính thức của VinFast.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${mulish.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
