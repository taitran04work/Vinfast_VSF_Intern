import { useTranslations } from "next-intl";
import { CalendarCheck, ChevronRight, Globe, Mail, MapPin, Phone } from "lucide-react";
import { contact } from "@/config/footer";
import { Link } from "@/i18n/navigation";
import { SectionHeading } from "./section-heading";

export const SUPPORT_ID = "thong-tin-ho-tro";

/** Khối "Thông tin hỗ trợ" cuối mọi trang nội dung (site gốc): kênh CSKH, Speak-up, lối tắt dịch vụ */
export function SupportInfo() {
  const t = useTranslations("Content.support");
  const row = "flex items-center gap-3 text-[0.9375rem] text-body hover:text-brand";
  return (
    <section aria-labelledby={SUPPORT_ID} className="mt-16">
      <SectionHeading id={SUPPORT_ID}>{t("title")}</SectionHeading>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-lg border border-line p-6">
          <h3 className="text-xs font-semibold tracking-wider text-ink uppercase">
            {t("customerService")}
          </h3>
          <a href={contact.hotline.href} className={row}>
            <Phone aria-hidden className="size-4 text-brand" />
            {t("hotline", { phone: contact.hotline.label })}
          </a>
          <a href={`mailto:${contact.email}`} className={row}>
            <Mail aria-hidden className="size-4 text-brand" />
            {contact.email}
          </a>
          <h3 className="mt-3 text-xs font-semibold tracking-wider text-danger uppercase">
            {t("speakUp")}
          </h3>
          <a href={contact.speakUpUrl} target="_blank" rel="noopener noreferrer" className={row}>
            <Globe aria-hidden className="size-4 text-brand" />
            {contact.speakUpUrl.replace("https://", "")}
          </a>
          <a href={`mailto:${contact.speakUpEmail}`} className={row}>
            <Mail aria-hidden className="size-4 text-brand" />
            {contact.speakUpEmail}
          </a>
        </div>
        <div className="flex flex-col rounded-lg border border-line p-6">
          <h3 className="text-xs font-semibold tracking-wider text-ink uppercase">
            {t("shortcuts")}
          </h3>
          {(
            [
              { key: "booking", href: "/dat-lich-dich-vu", icon: CalendarCheck },
              { key: "locations", href: "/showroom-tram-sac", icon: MapPin },
            ] as const
          ).map(({ key, href, icon: Icon }) => (
            <Link
              key={key}
              href={href}
              className="flex min-h-12 items-center gap-3 border-b border-line text-[0.9375rem] text-ink last:border-0 hover:text-brand"
            >
              <Icon aria-hidden className="size-4 text-brand" />
              <span className="flex-1">{t(key)}</span>
              <ChevronRight aria-hidden className="size-4 text-muted" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
