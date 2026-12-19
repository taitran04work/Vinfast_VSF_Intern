import { use } from "react";
import { setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { MAIN_CONTENT_ID, SkipLink } from "@/components/layout/skip-link";
import type { AppLocale } from "@/i18n/routing";

/** Khung chung của site công khai: skip link + header + footer. Admin sau này đứng ngoài nhóm này. */
export default function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  // Layout render độc lập với layout cha, nên phải báo locale lại thì mới render tĩnh được
  setRequestLocale(use(params).locale as AppLocale);

  return (
    <>
      <SkipLink />
      <SiteHeader />
      <div id={MAIN_CONTENT_ID} tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </div>
      <SiteFooter />
    </>
  );
}
