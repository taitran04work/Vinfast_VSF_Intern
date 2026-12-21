import { useTranslations } from "next-intl";
import { ArrowRight, CalendarCheck, Globe, Mail, MapPin, Phone } from "lucide-react";
import { contact } from "@/config/footer";
import { sectionScroll } from "@/components/listing/constants";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export const SUPPORT_ID = "thong-tin-ho-tro";

const card =
  "group flex flex-col gap-3 rounded-lg bg-white p-6 transition-shadow hover:shadow-[0_16px_40px_-24px_rgba(0,0,0,0.3)]";
const iconBox =
  "inline-flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand transition-colors group-hover:bg-brand group-hover:text-white";

/** Khối "Thông tin hỗ trợ" cuối mọi trang nội dung: hotline, email, lối tắt đặt lịch và tìm địa điểm, Speak-up */
export function SupportInfo() {
  const t = useTranslations("Content.support");
  return (
    <section
      id={SUPPORT_ID}
      aria-labelledby={`${SUPPORT_ID}-title`}
      className={cn("bg-surface py-16 md:py-20", sectionScroll)}
    >
      <div className="mx-auto max-w-[1120px] px-4 md:px-8">
        <h2
          id={`${SUPPORT_ID}-title`}
          className="text-[1.75rem] leading-tight font-light tracking-[-0.02em] text-ink md:text-[2.25rem]"
        >
          {t("title")}
        </h2>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <a href={contact.hotline.href} className={card}>
            <span className={iconBox}>
              <Phone aria-hidden className="size-5" />
            </span>
            <span className="text-sm text-muted">
              {t("hotline", { phone: t("customerService") })}
            </span>
            <span className="text-lg font-semibold whitespace-nowrap text-ink">
              {contact.hotline.label}
            </span>
          </a>
          <a href={`mailto:${contact.email}`} className={card}>
            <span className={iconBox}>
              <Mail aria-hidden className="size-5" />
            </span>
            <span className="text-sm text-muted">Email</span>
            <span className="text-[0.9375rem] font-semibold [overflow-wrap:anywhere] text-ink">
              {contact.email}
            </span>
          </a>
          {(
            [
              { key: "booking", href: "/dat-lich-dich-vu", icon: CalendarCheck },
              { key: "locations", href: "/showroom-tram-sac", icon: MapPin },
            ] as const
          ).map(({ key, href, icon: Icon }) => (
            <Link key={key} href={href} className={card}>
              <span className={iconBox}>
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="text-sm text-muted">{t("shortcuts")}</span>
              <span className="flex items-center justify-between gap-2 text-lg font-semibold text-ink">
                {t(key)}
                <ArrowRight
                  aria-hidden
                  className="size-5 text-brand transition-transform group-hover:translate-x-1"
                />
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <span className="font-semibold text-danger">{t("speakUp")}</span>
          <a
            href={contact.speakUpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-brand"
          >
            <Globe aria-hidden className="size-4" />
            {contact.speakUpUrl.replace("https://", "").replace(/\/$/, "")}
          </a>
          <a
            href={`mailto:${contact.speakUpEmail}`}
            className="inline-flex items-center gap-1.5 hover:text-brand"
          >
            <Mail aria-hidden className="size-4" />
            {contact.speakUpEmail}
          </a>
        </p>
      </div>
    </section>
  );
}
