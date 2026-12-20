"use client";

import { useTranslations } from "next-intl";
import { LogIn } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";

/** Phiên hết hạn hoặc đã đăng xuất (cookie còn nhưng không hợp lệ): mời đăng nhập lại ngay trong trang. */
export function LoginPrompt() {
  const t = useTranslations("Account");
  const { openAuth } = useAuth();
  return (
    <div className="flex flex-col items-start gap-4 rounded-sm border border-line p-6">
      <p className="text-body">{t("loginRequired")}</p>
      <Button onClick={() => openAuth("login")}>
        <LogIn aria-hidden />
        {t("login")}
      </Button>
    </div>
  );
}
