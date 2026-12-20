"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { revalidateCatalog, useAdminQuery, useApiFeedback } from "./shared";

/**
 * Biểu phí lăn bánh (`fees`) và gói vay (`loans`): sửa dạng JSON, API kiểm tra cấu trúc trước khi lưu.
 * Cấu trúc giống data/catalog/fees.json và loans.json.
 */
export function SettingsPanel() {
  return (
    <div className="grid gap-8 xl:grid-cols-2">
      <SettingEditor settingKey="fees" />
      <SettingEditor settingKey="loans" />
    </div>
  );
}

function SettingEditor({ settingKey }: { settingKey: "fees" | "loans" }) {
  const t = useTranslations("Admin.settings");
  const ta = useTranslations("Admin");
  const feedback = useApiFeedback();
  const { data, reload } = useAdminQuery<Record<string, unknown>>(
    `/admin/settings/${settingKey}`,
    {},
  );
  const [draft, setDraft] = useState<string>();
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const text = draft ?? (data ? JSON.stringify(data, null, 2) : "");

  async function save() {
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      setErrors([t("invalidJson")]);
      return;
    }
    setPending(true);
    const res = await api(`/admin/settings/${settingKey}`, { method: "PUT", json: body });
    setPending(false);
    if (!res.ok) {
      // API trả đường dẫn trường -> thông báo (vd. "car.plateFee.areaI": "Input should be ...")
      setErrors(Object.entries(res.error.fields ?? {}).map(([k, v]) => `${k}: ${v}`));
      feedback(res);
      return;
    }
    setErrors([]);
    toast.success(ta("saved"));
    if (!(await revalidateCatalog())) toast.warning(ta("revalidateFailed"));
    setDraft(undefined);
    await reload();
  }

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold text-ink">{t(`${settingKey}.title`)}</h2>
        <p className="text-sm text-muted">{t(`${settingKey}.hint`)}</p>
      </div>
      <Textarea
        aria-label={t(`${settingKey}.title`)}
        value={text}
        onChange={(e) => setDraft(e.target.value)}
        spellCheck={false}
        rows={24}
        className="font-mono text-xs leading-relaxed"
      />
      {errors.length > 0 && (
        <ul role="alert" className="list-inside list-disc text-sm text-danger">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <div className="flex gap-3">
        <Button onClick={save} loading={pending} disabled={!data}>
          {ta("save")}
        </Button>
        {draft !== undefined && (
          <Button
            variant="secondary"
            onClick={() => {
              setDraft(undefined);
              setErrors([]);
            }}
          >
            {t("reset")}
          </Button>
        )}
      </div>
    </section>
  );
}
