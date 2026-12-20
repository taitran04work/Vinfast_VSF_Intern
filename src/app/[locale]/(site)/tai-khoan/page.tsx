import { use } from "react";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

/** /tai-khoan → Xe của tôi (trang đầu của khu tài khoản). */
export default function Page({ params }: PageProps<"/[locale]/tai-khoan">) {
  const locale = use(params).locale as AppLocale;
  redirect({ href: "/tai-khoan/xe-cua-toi", locale });
}
