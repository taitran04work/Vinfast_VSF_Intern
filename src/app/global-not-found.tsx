import type { Metadata } from "next";
import Link from "next/link";
import { mulish } from "./fonts";
import "./globals.css";

// 404 cho URL không khớp route nào (ngoài /vi, /en). Không đi qua layout nên phải tự nạp CSS/font.
// Bật bằng experimental.globalNotFound trong next.config.ts.
export const metadata: Metadata = {
  title: "404 — Không tìm thấy trang / Page not found",
};

export default function GlobalNotFound() {
  return (
    <html lang="vi" className={`${mulish.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-hero text-brand">404</p>
        <h1 className="text-title">Không tìm thấy trang</h1>
        <p className="text-muted">Page not found</p>
        <Link href="/vi" className="text-brand underline-offset-4 hover:underline">
          Về trang chủ / Back to home
        </Link>
      </body>
    </html>
  );
}
