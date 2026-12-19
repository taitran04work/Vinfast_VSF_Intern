import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import type { AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/dat-lai-mat-khau">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Auth.reset" });
  return { title: t("metaTitle") };
}

/** Đặt lại mật khẩu từ link quên mật khẩu (F-03, SPEC §6.4). Token nằm trên URL nên form đọc ở client. */
export default async function Page({ params }: PageProps<"/[locale]/dat-lai-mat-khau">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
