import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Mail, Phone } from "lucide-react";
import { contact, ecosystem, newsletterBackground, socials } from "@/config/footer";
import { Logo } from "./logo";
import { FooterLinks } from "./footer-links";
import { NewsletterForm } from "./newsletter-form";

/** Năm hiện tại, cache lại để trang vẫn prerender được (cacheComponents không cho đọc giờ trực tiếp). */
async function currentYear() {
  "use cache";
  return new Date().getFullYear();
}

/** lucide 1.x đã bỏ icon thương hiệu nên vẽ tay 2 icon mạng xã hội */
const socialIcons = {
  facebook: (
    <path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8Z" />
  ),
  youtube: (
    <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15V9l5.8 3-5.8 3Z" />
  ),
} as const;

const contactLink =
  "inline-flex min-h-10 items-center gap-3 text-base text-brand transition-colors hover:text-brand-hover hover:underline";

/**
 * Footer (SPEC F-02): dải đăng ký nhận tin + 3 cột (thông tin, link, liên hệ).
 * Phần pháp nhân của site gốc (MST, người đại diện, logo Bộ Công Thương) được thay bằng
 * dòng ghi chú bản sao, để không giả danh doanh nghiệp thật.
 */
export async function SiteFooter() {
  const t = await getTranslations("Footer");
  const year = await currentYear();

  return (
    <>
      <section
        aria-labelledby="newsletter-title"
        className="relative isolate overflow-hidden bg-navy px-4 py-16 text-center text-white md:py-24"
      >
        <Image
          src={newsletterBackground}
          alt=""
          fill
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-black/40" aria-hidden />
        <h2
          id="newsletter-title"
          className="text-[2rem] leading-tight font-light text-white md:text-[2.5rem]"
        >
          {t("newsletter.title")}
        </h2>
        <p className="mt-3 mb-6 text-lg">{t("newsletter.body")}</p>
        <NewsletterForm />
      </section>

      <footer className="bg-[#f8f8f8] text-body">
        <h2 className="sr-only">{t("title")}</h2>
        <div className="mx-auto grid max-w-[1600px] gap-10 px-4 py-12 md:px-8 lg:grid-cols-12 lg:gap-6">
          <div className="flex flex-col gap-5 lg:col-span-6">
            <Logo className="text-xl [&_svg]:h-8" />
            <p className="max-w-[560px] text-sm text-ink">{t("cloneNotice")}</p>

            <div className="flex w-fit flex-wrap items-center gap-x-6 gap-y-1 bg-white px-4 py-2 text-base">
              <span className="font-medium text-ink">{t("ecosystem")}</span>
              {ecosystem.map((e) => (
                <a
                  key={e.label}
                  href={e.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-8 items-center text-subtle transition-colors hover:text-brand"
                >
                  {e.label}
                  <span className="sr-only"> {t("opensInNewTab")}</span>
                </a>
              ))}
            </div>

            <p className="text-xs text-ink">
              {t("rights")}
              <br />
              {t("copyright", { year })}
            </p>
          </div>

          <nav aria-label={t("title")} className="lg:col-span-3">
            <FooterLinks />
          </nav>

          <address className="flex flex-col gap-1 not-italic lg:col-span-3">
            <h3 className="text-sm font-semibold text-ink">{t("customerService")}</h3>
            <a href={contact.hotline.href} className={contactLink}>
              <Phone className="size-4 text-muted" aria-hidden />
              {t("hotlineBranch", { phone: contact.hotline.label })}
            </a>
            <a href={`mailto:${contact.email}`} className={contactLink}>
              <Mail className="size-4 text-muted" aria-hidden />
              {contact.email}
            </a>

            <h3 className="mt-4 text-sm font-semibold text-ink">{t("speakUp")}</h3>
            <a
              href={contact.speakUpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={contactLink}
            >
              <Phone className="size-4 text-muted" aria-hidden />
              {contact.speakUpUrl}
              <span className="sr-only"> {t("opensInNewTab")}</span>
            </a>
            <a href={`mailto:${contact.speakUpEmail}`} className={contactLink}>
              <Mail className="size-4 text-muted" aria-hidden />
              {contact.speakUpEmail}
            </a>

            <h3 className="mt-4 text-base font-semibold text-ink">{t("connect")}</h3>
            <ul className="flex gap-2">
              {socials.map((s) => (
                <li key={s.key}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${s.label} ${t("opensInNewTab")}`}
                    className="inline-flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-white hover:text-brand"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden>
                      {socialIcons[s.key]}
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </address>
        </div>
      </footer>
    </>
  );
}
