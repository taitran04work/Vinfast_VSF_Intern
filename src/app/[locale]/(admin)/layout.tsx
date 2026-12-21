import { use } from "react";
import { setRequestLocale } from "next-intl/server";
import { AuthProvider } from "@/components/auth/auth-provider";
import type { AppLocale } from "@/i18n/routing";

/**
 * Khung riêng cho trang quản trị: không dùng header, footer, cuộn mượt và hiệu ứng của site công khai.
 * Chỉ giữ AuthProvider để có phiên đăng nhập và modal đăng nhập (F-03).
 */
export default function AdminLayout({ children, params }: LayoutProps<"/[locale]">) {
  setRequestLocale(use(params).locale as AppLocale);
  return (
    <AuthProvider>
      <div className="flex min-h-dvh flex-1 flex-col bg-surface">{children}</div>
    </AuthProvider>
  );
}
