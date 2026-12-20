import type { Metadata } from "next";
import { AccountSidebar } from "@/components/account/account-sidebar";

export const metadata: Metadata = { robots: { index: false } };

/**
 * Khu tài khoản (F-40 → F-42). proxy.ts chuyển về modal đăng nhập khi thiếu cookie phiên; dữ liệu lấy ở
 * client qua API (API mới là nơi kiểm tra quyền), nên khung trang vẫn prerender tĩnh.
 */
export default function AccountLayout({ children }: LayoutProps<"/[locale]/tai-khoan">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12 lg:py-14">
      <AccountSidebar />
      <main className="min-w-0">{children}</main>
    </div>
  );
}
