"use client";

import { useActionState, useId } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Honeypot } from "@/components/ui/honeypot";
import { subscribeNewsletter, type NewsletterState } from "@/lib/forms";

const initialState: NewsletterState = { status: "idle", email: "" };

/**
 * Form nhận tin. Rà theo ui-ux-pro-max:
 * - Có <label> gắn với input (ẩn bằng sr-only, tiêu đề ngay phía trên nói rõ mục đích).
 * - Bấm gửi: nút hiện loading; xong thì báo thành công hoặc lỗi ngay dưới ô nhập.
 * - Lỗi: giữ nguyên email đã nhập, ô được đánh dấu aria-invalid và nối với câu lỗi.
 * - Gửi thẳng từ trình duyệt lên API `POST /newsletter` (giới hạn theo IP người gửi, có ô bẫy bot).
 */
export function NewsletterForm() {
  const t = useTranslations("Footer.newsletter");
  const [state, formAction, pending] = useActionState(subscribeNewsletter, initialState);
  const id = useId();
  const inputId = `${id}-email`;
  const msgId = `${id}-msg`;
  const invalid = state.status !== "idle" && state.status !== "success";

  return (
    <form action={formAction} noValidate className="relative mx-auto w-full max-w-[686px]">
      <Honeypot />
      <label htmlFor={inputId} className="sr-only">
        {t("emailLabel")}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:gap-0">
        <Input
          // key đổi khi thành công để xoá ô; khi lỗi giữ giá trị đã nhập
          key={state.status === "success" ? "done" : "edit"}
          id={inputId}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          placeholder={t("placeholder")}
          aria-invalid={invalid || undefined}
          aria-describedby={msgId}
          className="border-white sm:rounded-r-none"
        />
        <Button
          type="submit"
          loading={pending}
          className="h-12 shrink-0 px-10 font-bold tracking-[0.1em] uppercase sm:w-[205px] sm:rounded-l-none"
        >
          {t("submit")}
        </Button>
      </div>
      <p id={msgId} aria-live="polite" className="mt-2 min-h-5 text-sm">
        {state.status === "success" && (
          <span className="inline-flex items-center gap-1.5 text-white">
            <CheckCircle2 className="size-4 text-success" aria-hidden />
            {t("success")}
          </span>
        )}
        {state.status === "invalid" && <span className="text-[#ffb4bb]">{t("invalidEmail")}</span>}
        {state.status === "error" && <span className="text-[#ffb4bb]">{t("error")}</span>}
        {state.status === "rateLimited" && (
          <span className="text-[#ffb4bb]">{t("rateLimited")}</span>
        )}
      </p>
      <p className="text-center text-xs text-white/90">
        {t.rich("consent", {
          link: (chunks) => (
            <Link href="/dieu-khoan#bao-ve-du-lieu" className="font-bold hover:underline">
              {chunks}
            </Link>
          ),
        })}
      </p>
    </form>
  );
}
