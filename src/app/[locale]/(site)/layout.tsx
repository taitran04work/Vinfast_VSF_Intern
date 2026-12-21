import { Suspense, use } from "react";
import { setRequestLocale } from "next-intl/server";
import { AuthProvider } from "@/components/auth/auth-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AutoMotion } from "@/components/motion/auto-motion";
import { RouteScrollSync, SmoothScroll } from "@/components/motion/smooth-scroll";
import { MAIN_CONTENT_ID, SkipLink } from "@/components/layout/skip-link";
import type { AppLocale } from "@/i18n/routing";

/**
 * Khung chung của site công khai: skip link + header + footer (trang /admin có khung riêng ở (admin)),
 * cuộn mượt và hiệu ứng hiện dần khi cuộn (components/motion).
 */
export default function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  // Layout render độc lập với layout cha, nên phải báo locale lại thì mới render tĩnh được
  setRequestLocale(use(params).locale as AppLocale);

  return (
    <AuthProvider>
      <SmoothScroll>
        <SkipLink />
        <SiteHeader />
        <div
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="flex flex-1 flex-col overflow-x-clip outline-none"
        >
          {children}
        </div>
        <SiteFooter />
        {/* Cuộn mượt + hiện dần khi cuộn cho mọi trang (dùng usePathname nên cần Suspense) */}
        <Suspense fallback={null}>
          <RouteScrollSync />
          <AutoMotion />
        </Suspense>
      </SmoothScroll>
    </AuthProvider>
  );
}
