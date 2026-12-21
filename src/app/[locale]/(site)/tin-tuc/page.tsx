import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

/** /tin-tuc -> chuyên mục đầu tiên */
export default async function Page({ params }: PageProps<"/[locale]/tin-tuc">) {
  const locale = (await params).locale as AppLocale;
  setRequestLocale(locale);
  redirect({ href: "/tin-tuc/cong-ty", locale });
}
