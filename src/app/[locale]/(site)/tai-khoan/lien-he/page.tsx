import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactForm } from "@/components/account/contact-form";
import type { AppLocale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tai-khoan/lien-he">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.contact" });
  return { title: t("metaTitle") };
}

/** Liên hệ (F-44) */
export default async function Page({ params }: PageProps<"/[locale]/tai-khoan/lien-he">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Account.contact" });
  return (
    <>
      <h1 className="mb-2 text-2xl font-semibold text-ink">{t("heading")}</h1>
      <p className="mb-6 text-body">{t("description")}</p>
      <ContactForm />
    </>
  );
}
