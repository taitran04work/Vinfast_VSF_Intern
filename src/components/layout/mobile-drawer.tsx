"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import {
  afterSalesGroups,
  carTabs,
  carTools,
  chargingGroups,
  hamburgerGroups,
  scooterTabs,
  simpleLinks,
} from "@/config/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { LocaleSwitcher } from "./locale-switcher";

const linkRow =
  "flex min-h-11 items-center justify-between gap-3 rounded-sm px-3 text-body transition-colors hover:bg-brand-50 hover:text-ink focus-visible:bg-brand-50";
const groupTitle = "mt-3 mb-1 px-2 text-xs font-semibold tracking-wide text-muted uppercase";

/** Link trong drawer: đóng drawer khi chuyển trang */
function DLink({
  href,
  children,
  className,
  onNavigate,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  onNavigate: () => void;
}) {
  if (!href.startsWith("/")) {
    const external = href.startsWith("http");
    return (
      <a
        href={href}
        onClick={onNavigate}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className={cn(linkRow, className)}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} onClick={onNavigate} className={cn(linkRow, className)}>
      {children}
    </Link>
  );
}

/**
 * Menu hamburger (SPEC F-01): mở từ phải, dùng cho cả mobile (thay menu ngang) và desktop
 * (nhóm tiện ích, tin tức, hỗ trợ giống hamburger-menu-v2 của site gốc).
 * Radix Dialog lo khoá cuộn trang, giữ focus trong menu, Esc để đóng, trả focus về nút mở.
 */
export function MobileDrawer({ trigger }: { trigger: React.ReactNode }) {
  const t = useTranslations();
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        side="right"
        className="flex flex-col p-0 sm:max-w-[440px]"
        aria-describedby={undefined}
      >
        <div className="flex h-header shrink-0 items-center px-6 xl:border-0">
          <Logo />
          <DialogTitle className="sr-only">{t("Nav.menu")}</DialogTitle>
          <DialogDescription className="sr-only">{t("Nav.mainNav")}</DialogDescription>
        </div>

        <nav
          aria-label={t("Nav.mainNav")}
          className="flex-1 overflow-y-auto px-4 pt-2 pb-8 md:px-6"
        >
          {/* Desktop đã có menu ngang: drawer chỉ còn các nhóm tiện ích như site gốc */}
          <div className="border-b border-line pb-3 xl:hidden">
            <DLink
              onNavigate={close}
              href={simpleLinks.about}
              className="text-base font-medium text-ink"
            >
              {t("Nav.about")}
            </DLink>

            <Accordion type="multiple">
              <AccordionItem value="cars" className="border-0">
                <AccordionTrigger className="px-2 py-3 text-base">{t("Nav.cars")}</AccordionTrigger>
                <AccordionContent className="pb-2">
                  {carTabs.map((tab) => (
                    <div key={tab.key}>
                      <p className={groupTitle}>
                        {t(`Nav.tabs.${tab.key}` as "Nav.tabs.personal")}
                      </p>
                      {tab.items.map((c) => (
                        <DLink onNavigate={close} key={c.href} href={c.href}>
                          <span className="font-medium text-ink">{c.name}</span>
                          <span className="text-xs text-muted">{t(`Segments.${c.segment}`)}</span>
                        </DLink>
                      ))}
                    </div>
                  ))}
                  <p className={groupTitle}>{t("Nav.toolsTitle")}</p>
                  {carTools.map((l) => (
                    <DLink onNavigate={close} key={l.key} href={l.href}>
                      {t(`Nav.links.${l.key}` as "Nav.links.compare")}
                    </DLink>
                  ))}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="scooters" className="border-0">
                <AccordionTrigger className="px-2 py-3 text-base">
                  {t("Nav.scooters")}
                </AccordionTrigger>
                <AccordionContent className="pb-2">
                  {scooterTabs.map((tab) => (
                    <div key={tab.key}>
                      <p className={groupTitle}>{t(`Nav.tabs.${tab.key}` as "Nav.tabs.premium")}</p>
                      {tab.items.map((s) => (
                        <DLink onNavigate={close} key={s.href} href={s.href}>
                          <span className="font-medium text-ink">{s.name}</span>
                          <span className="text-xs text-muted">
                            {format.number(s.priceFrom, "currency")}
                          </span>
                        </DLink>
                      ))}
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="afterSales" className="border-0">
                <AccordionTrigger className="px-2 py-3 text-base">
                  {t("Nav.afterSales")}
                </AccordionTrigger>
                <AccordionContent className="pb-2">
                  {afterSalesGroups.map((g) => (
                    <div key={g.key}>
                      <p className={groupTitle}>{t(`Nav.tabs.${g.key}` as "Nav.tabs.car")}</p>
                      {g.items.map((l) => (
                        <DLink onNavigate={close} key={l.href} href={l.href}>
                          {t(`Nav.links.${l.key}` as "Nav.links.warranty")}
                        </DLink>
                      ))}
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="charging" className="border-0">
                <AccordionTrigger className="px-2 py-3 text-base">
                  {t("Nav.charging")}
                </AccordionTrigger>
                <AccordionContent className="pb-2">
                  {chargingGroups.map((g) => (
                    <div key={g.key}>
                      <p className={groupTitle}>{t(`Nav.tabs.${g.key}` as "Nav.tabs.car")}</p>
                      {g.items.map((l) => (
                        <DLink onNavigate={close} key={l.href} href={l.href}>
                          {t(`Nav.links.${l.key}` as "Nav.links.chargingStations")}
                        </DLink>
                      ))}
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <DLink
              onNavigate={close}
              href={simpleLinks.accessories}
              className="text-base font-medium text-ink"
            >
              {t("Nav.accessories")}
            </DLink>
            <DLink
              onNavigate={close}
              href={simpleLinks.energy}
              className="text-base font-medium text-ink"
            >
              {t("Nav.energy")}
            </DLink>
          </div>

          <div className="flex flex-col gap-6 pt-4 xl:pt-0">
            {hamburgerGroups.map((g) => (
              <div key={g.key}>
                <p className="mb-2 px-0 text-lg text-ink">
                  {t(`Nav.tabs.${g.key}` as "Nav.tabs.utilities")}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {g.items.map((l) => (
                    <li key={l.href}>
                      <DLink
                        onNavigate={close}
                        href={l.href}
                        className="text-[0.9375rem] font-medium text-ink"
                      >
                        {t(`Nav.links.${l.key}` as "Nav.links.faq")}
                      </DLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className="flex shrink-0 flex-col gap-3 border-t border-line p-4">
          <LocaleSwitcher />
          <Link href="/lai-thu" onClick={close} className={buttonVariants({ block: true })}>
            {t("Nav.links.testDrive")}
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
