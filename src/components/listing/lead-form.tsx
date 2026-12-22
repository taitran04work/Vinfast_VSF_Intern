"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { Honeypot } from "@/components/ui/honeypot";
import type { Province } from "@/lib/catalog/types";
import { EMPTY_LEAD, PURCHASE_PLANS, submitLead, type LeadState } from "@/lib/forms";

export const LEAD_FORM_ID = "bao-gia";
/** Sự kiện để nút "Nhận báo giá" trên thẻ xe chọn sẵn mẫu xe trong form */
export const LEAD_MODEL_EVENT = "lead:select-model";

const initialState: LeadState = {
  status: "idle",
  errors: {},
  values: EMPTY_LEAD,
};

/**
 * Form "Nhận báo giá & Ưu đãi" (SPEC F-04). Rà theo ui-ux-pro-max:
 * - Nhãn hiện rõ trên từng ô, dấu * cho trường bắt buộc; lỗi hiện ngay dưới ô, ô lỗi có aria-invalid.
 * - Gửi lỗi: giữ lại mọi giá trị đã nhập và đưa focus về ô lỗi đầu tiên.
 * - Nút gửi luôn bấm được, chỉ khoá khi đang gửi (có spinner).
 * - Gửi thẳng từ trình duyệt lên API `POST /leads` (giới hạn theo IP người gửi, có ô bẫy bot).
 */
export function LeadForm({
  models,
  background,
  defaultModel = "",
  provinces,
}: {
  models: { value: string; label: string }[];
  background: string;
  /** Mẫu xe chọn sẵn (trang chi tiết xe) */
  defaultModel?: string;
  /** Có thì form hỏi thêm tỉnh thành và kế hoạch sở hữu (trang xe máy, SPEC F-14) */
  provinces?: Province[];
}) {
  const t = useTranslations("Listing.lead");
  const [model, setModel] = useState(defaultModel);
  const [state, formAction, pending] = useActionState(async (prev: LeadState, data: FormData) => {
    const next = await submitLead(prev, data);
    if (next.status === "success") setModel(defaultModel);
    return next;
  }, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  // Nút "Nhận báo giá" ở thẻ xe gửi sự kiện kèm slug -> chọn sẵn mẫu xe
  useEffect(() => {
    const onSelect = (e: Event) => setModel((e as CustomEvent<string>).detail);
    window.addEventListener(LEAD_MODEL_EVENT, onSelect);
    return () => window.removeEventListener(LEAD_MODEL_EVENT, onSelect);
  }, []);

  // Server báo lỗi: đưa focus về ô lỗi đầu tiên để người dùng sửa ngay
  useEffect(() => {
    if (state.status === "invalid") {
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    }
  }, [state]);

  const err = (f: keyof LeadState["errors"]) =>
    state.errors[f] ? t(`errors.${state.errors[f]}`) : undefined;
  const describe = (id: string, f: keyof LeadState["errors"]) =>
    state.errors[f] ? `${id}-msg` : undefined;
  // Đổi key khi thành công để các ô về trống; khi lỗi giữ nguyên giá trị server trả về
  const formKey = state.status === "success" ? "done" : "edit";

  return (
    <section
      id={LEAD_FORM_ID}
      aria-labelledby="lead-title"
      className="relative isolate scroll-mt-[calc(var(--spacing-header)+3.5rem)] py-12 md:py-20"
    >
      <Image src={background} alt="" fill sizes="100vw" className="-z-10 object-cover" />
      <div className="mx-auto flex max-w-[1600px] justify-end px-4 md:px-8">
        <div className="w-full max-w-[560px] rounded-lg bg-white p-6 shadow-lg md:p-10">
          <h2
            id="lead-title"
            className="text-center text-[2rem] leading-tight font-light text-ink md:text-[2.5rem]"
          >
            {t("title")}
          </h2>
          <p className="mt-3 text-center text-muted">{t("body")}</p>

          <form
            ref={formRef}
            key={formKey}
            action={formAction}
            // Gửi qua transition thay vì để React tự reset form sau action: reset tự động làm ô chọn
            // mẫu xe (controlled) về trống khi có lỗi.
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              startTransition(() => formAction(data));
            }}
            noValidate
            className="relative mt-6 flex flex-col gap-4"
          >
            <Honeypot />
            <Field label={t("name")} htmlFor="lead-name" required error={err("name")}>
              <Input
                id="lead-name"
                name="name"
                autoComplete="name"
                required
                defaultValue={state.values.name}
                placeholder={t("namePlaceholder")}
                aria-invalid={!!state.errors.name || undefined}
                aria-describedby={describe("lead-name", "name")}
              />
            </Field>
            <Field label={t("phone")} htmlFor="lead-phone" required error={err("phone")}>
              <Input
                id="lead-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                defaultValue={state.values.phone}
                placeholder={t("phonePlaceholder")}
                aria-invalid={!!state.errors.phone || undefined}
                aria-describedby={describe("lead-phone", "phone")}
              />
            </Field>
            <Field label={t("email")} htmlFor="lead-email" required error={err("email")}>
              <Input
                id="lead-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                defaultValue={state.values.email}
                placeholder={t("emailPlaceholder")}
                aria-invalid={!!state.errors.email || undefined}
                aria-describedby={describe("lead-email", "email")}
              />
            </Field>
            <Field label={t("model")} htmlFor="lead-model">
              <NativeSelect
                id="lead-model"
                name="model"
                placeholder={t("modelPlaceholder")}
                value={model || state.values.model}
                onChange={(e) => setModel(e.target.value)}
              >
                {models.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {provinces && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("province")} htmlFor="lead-province">
                  <NativeSelect
                    id="lead-province"
                    name="province"
                    defaultValue={state.values.province}
                  >
                    <option value="">{t("provincePlaceholder")}</option>
                    {provinces.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label={t("plan")} htmlFor="lead-plan">
                  <NativeSelect id="lead-plan" name="plan" defaultValue={state.values.plan}>
                    <option value="">{t("planPlaceholder")}</option>
                    {PURCHASE_PLANS.map((p) => (
                      <option key={p} value={p}>
                        {t(`plans.${p}`)}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              </div>
            )}
            <div>
              <CheckboxField
                id="lead-consent"
                name="consent"
                aria-invalid={!!state.errors.consent || undefined}
                aria-describedby={describe("lead-consent", "consent")}
                label={t.rich("consent", {
                  link: (chunks) => (
                    <Link
                      href="/dieu-khoan#bao-ve-du-lieu"
                      className="font-medium text-brand hover:underline"
                    >
                      {chunks}
                    </Link>
                  ),
                })}
              />
              {state.errors.consent && (
                <p id="lead-consent-msg" role="alert" className="mt-1.5 text-xs text-danger">
                  {err("consent")}
                </p>
              )}
            </div>

            <Button type="submit" loading={pending} block className="mt-2">
              {t("submit")}
            </Button>
            <p aria-live="polite" className="text-center text-sm">
              {state.status === "success" && <span className="text-success">{t("success")}</span>}
              {state.status === "invalid" && <span className="text-danger">{t("fixErrors")}</span>}
              {state.status === "error" && <span className="text-danger">{t("error")}</span>}
              {state.status === "rateLimited" && (
                <span className="text-danger">{t("rateLimited")}</span>
              )}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
