"use client";

import { useLocale, useTranslations } from "next-intl";
import { User } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "./auth-provider";

const ACCOUNT_HOME = "/tai-khoan/xe-cua-toi";

/**
 * Nút "Tài khoản" trên header (F-01, F-03): chưa đăng nhập thì mở modal đăng nhập rồi vào trang tài khoản;
 * đã đăng nhập thì hiện tên và dẫn thẳng tới trang tài khoản.
 */
export function AccountButton() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const { user, openAuth } = useAuth();
  const className = cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-10 max-w-48 px-3");

  if (user) {
    const firstName = user.name.trim().split(/\s+/).pop() ?? user.name;
    return (
      <Link
        href={user.role === "admin" ? "/admin" : ACCOUNT_HOME}
        className={className}
        aria-label={t("openAccount")}
      >
        <User aria-hidden />
        <span className="sr-only truncate sm:not-sr-only">{firstName}</span>
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={className}
      // Đang kiểm tra phiên (user === undefined): vẫn bấm được, mở modal như khách
      onClick={() => openAuth("login", `/${locale}${ACCOUNT_HOME}`)}
    >
      <User className="sm:hidden" aria-hidden />
      <span className="sr-only sm:not-sr-only">{t("account")}</span>
    </button>
  );
}
