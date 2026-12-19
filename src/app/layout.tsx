import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VinFast Web Clone 3D",
  description: "Dự án thực tập — không phải website chính thức của VinFast.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
