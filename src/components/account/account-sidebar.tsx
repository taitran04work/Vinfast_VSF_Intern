"use client";

import { useTranslations } from "next-intl";
import { Car, Headset, History, KeyRound, LogOut, Mail, Star, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const NAV = [
  { key: "vehicles", href: "/tai-khoan/xe-cua-toi", icon: Car },
  { key: "history", href: "/tai-khoan/lich-su-giao-dich", icon: History },
  { key: "support", href: "/tai-khoan/ho-tro", icon: Headset },
  { key: "contact", href: "/tai-khoan/lien-he", icon: Mail },
  { key: "profile", href: "/tai-khoan/thong-tin", icon: UserRound },
  { key: "password", href: "/tai-khoan/thong-tin#doi-mat-khau", icon: KeyRound },
] as const;

/** Sidebar tài khoản (F-40): lời chào, khối VinClub, menu, đăng xuất. */
export function AccountSidebar() {
  const t = useTranslations("Account");
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <aside className="flex flex-col gap-5">
      <div>
        <p className="text-sm text-muted">{t("greeting")}</p>
        <p className="truncate text-xl font-semibold text-ink">
          {user ? user.name : <span className="inline-block h-6 w-32 animate-pulse bg-surface" />}
        </p>
      </div>
      <div className="flex gap-3 rounded-sm bg-gradient-to-br from-brand to-brand-active p-4 text-white">
        <Star className="size-5 shrink-0" aria-hidden />
        <div>
          <p className="font-semibold">{t("vinclub")}</p>
          <p className="text-xs text-white/80">{t("vinclubText")}</p>
        </div>
      </div>
      <nav aria-label={t("metaTitle")}>
        <ul className="flex gap-1 overflow-x-auto lg:flex-col">
          {NAV.map(({ key, href, icon: Icon }) => {
            const active = !href.includes("#") && pathname === href;
            return (
              <li key={key} className="shrink-0">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm whitespace-nowrap transition-colors",
                    active ? "bg-brand-50 font-medium text-brand" : "text-body hover:bg-surface",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {t(`nav.${key}`)}
                </Link>
              </li>
            );
          })}
          <li className="shrink-0">
            <button
              type="button"
              onClick={() => {
                // Rời trang trước: trang tài khoản thấy user = null sẽ mở modal đăng nhập
                router.push("/");
                void logout();
              }}
              className="flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-sm whitespace-nowrap text-body hover:bg-surface"
            >
              <LogOut className="size-4" aria-hidden />
              {t("nav.logout")}
            </button>
          </li>
        </ul>
      </nav>
    </aside>
  );
}
