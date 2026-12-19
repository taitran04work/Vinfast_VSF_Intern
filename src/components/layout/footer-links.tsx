"use client";

import { Accordion } from "radix-ui";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { footerGroups, type FooterLink } from "@/config/footer";
import { cn } from "@/lib/utils";

const itemClass =
  "inline-flex min-h-11 items-center gap-1 text-base font-medium text-ink transition-colors hover:text-brand";

/** Link ngoài site mở tab mới, có chữ ẩn báo cho trình đọc màn hình */
function SmartLink({
  href,
  className,
  children,
}: Pick<FooterLink, "href"> & { className?: string; children: React.ReactNode }) {
  const t = useTranslations("Footer");
  if (href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
        <span className="sr-only"> {t("opensInNewTab")}</span>
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/**
 * Cột link giữa của footer. Nhóm có link con (Tin tức, Điều khoản chính sách)
 * mở/đóng tại chỗ như site gốc; Radix Accordion lo aria-expanded và bàn phím.
 */
export function FooterLinks() {
  const t = useTranslations("Footer.links");
  const label = (key: string) => t(key as "news");

  return (
    <Accordion.Root type="multiple" asChild>
      <ul className="flex flex-col">
        {footerGroups.map((g) =>
          g.items ? (
            <Accordion.Item key={g.key} value={g.key} asChild>
              <li>
                <Accordion.Header asChild>
                  <div>
                    <Accordion.Trigger className={cn(itemClass, "group")}>
                      {label(g.key)}
                      <ChevronDown
                        className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
                        aria-hidden
                      />
                    </Accordion.Trigger>
                  </div>
                </Accordion.Header>
                <Accordion.Content className="overflow-hidden data-[state=closed]:animate-[collapse_200ms_ease-out] data-[state=open]:animate-[expand_200ms_ease-out]">
                  <ul className="flex flex-col pb-2 pl-4">
                    {g.items.map((l) => (
                      <li key={l.key}>
                        <SmartLink
                          href={l.href}
                          className="inline-flex min-h-9 items-center py-1 text-sm text-body transition-colors hover:text-brand"
                        >
                          {label(l.key)}
                        </SmartLink>
                      </li>
                    ))}
                  </ul>
                </Accordion.Content>
              </li>
            </Accordion.Item>
          ) : (
            <li key={g.key}>
              <SmartLink href={g.href!} className={itemClass}>
                {label(g.key)}
              </SmartLink>
            </li>
          ),
        )}
      </ul>
    </Accordion.Root>
  );
}
