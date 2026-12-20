"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatVnd } from "@/lib/format";
import { Cell, Empty, Table, Toolbar, useAdminQuery, useApiFeedback } from "./shared";

type VoucherOut = components["schemas"]["VoucherOut"];
type VoucherForm = Omit<VoucherOut, "usedCount"> & { usedCount?: number };

/** Ngày giờ ISO -> giá trị cho <input type="datetime-local"> theo giờ máy */
const toLocal = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const fromLocal = (v: string) => new Date(v).toISOString();

function emptyVoucher(): VoucherForm {
  const now = new Date();
  const later = new Date(now.getTime() + 90 * 86_400_000);
  return {
    code: "",
    discount: 5,
    type: "percent",
    maxDiscount: null,
    validFrom: now.toISOString(),
    validTo: later.toISOString(),
    modelSlugs: [],
    usageLimit: null,
    active: true,
  };
}

/** Mã ưu đãi đặt cọc (F-20): thêm, sửa, tắt, xoá mã chưa dùng. */
export function VouchersPanel() {
  const t = useTranslations("Admin.vouchers");
  const format = useFormatter();
  const { data, reload } = useAdminQuery<VoucherOut[]>("/admin/vouchers", {});
  const [editing, setEditing] = useState<{ v: VoucherForm; isNew: boolean } | null>(null);

  return (
    <>
      <Toolbar>
        <Button
          size="sm"
          className="ml-auto"
          onClick={() => setEditing({ v: emptyVoucher(), isNew: true })}
        >
          <Plus className="size-4" aria-hidden />
          {t("add")}
        </Button>
      </Toolbar>
      <Table head={[t("code"), t("discount"), t("validity"), t("usage"), t("models"), ""]}>
        {!data?.length ? (
          <Empty loading={!data} colSpan={6} />
        ) : (
          data.map((v) => (
            <tr key={v.code}>
              <Cell className="font-medium text-ink">
                {v.code}
                <Badge tone={v.active ? "success" : "neutral"} className="ml-2">
                  {v.active ? t("on") : t("off")}
                </Badge>
              </Cell>
              <Cell>
                {v.type === "percent" ? `${v.discount}%` : formatVnd(v.discount)}
                {v.maxDiscount && (
                  <span className="block text-xs text-muted">
                    {t("max")}: {formatVnd(v.maxDiscount)}
                  </span>
                )}
              </Cell>
              <Cell className="text-xs">
                {format.dateTime(new Date(v.validFrom), "short")} –{" "}
                {format.dateTime(new Date(v.validTo), "short")}
              </Cell>
              <Cell>
                {v.usedCount}
                {v.usageLimit ? ` / ${v.usageLimit}` : ""}
              </Cell>
              <Cell className="text-xs">{v.modelSlugs.join(", ") || t("allModels")}</Cell>
              <Cell>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing({ v: { ...v }, isNew: false })}
                >
                  <Pencil className="size-4" aria-hidden />
                  {t("edit")}
                </Button>
              </Cell>
            </tr>
          ))
        )}
      </Table>
      {editing && (
        <VoucherDialog
          initial={editing.v}
          isNew={editing.isNew}
          onClose={async (changed) => {
            setEditing(null);
            if (changed) await reload();
          }}
        />
      )}
    </>
  );
}

function VoucherDialog({
  initial,
  isNew,
  onClose,
}: {
  initial: VoucherForm;
  isNew: boolean;
  onClose: (changed: boolean) => void;
}) {
  const t = useTranslations("Admin.vouchers");
  const ta = useTranslations("Admin");
  const feedback = useApiFeedback();
  const [v, setV] = useState(initial);
  const [models, setModels] = useState(initial.modelSlugs.join(", "));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const set = <K extends keyof VoucherForm>(k: K, value: VoucherForm[K]) =>
    setV((prev) => ({ ...prev, [k]: value }));
  const optNum = (s: string) => (s === "" ? null : Number(s));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const { usedCount: _used, ...body } = v;
    void _used;
    const res = await api(isNew ? "/admin/vouchers" : `/admin/vouchers/${v.code}`, {
      method: isNew ? "POST" : "PUT",
      json: {
        ...body,
        modelSlugs: models
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      },
    });
    setPending(false);
    const fields = feedback(res, ta("saved"));
    if (fields) return setErrors(fields);
    onClose(true);
  }

  async function remove() {
    if (!window.confirm(t("confirmDelete", { code: v.code }))) return;
    const res = await api(`/admin/vouchers/${v.code}`, { method: "DELETE" });
    if (!feedback(res, ta("deleted"))) onClose(true);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose(false)}>
      <DialogContent className="max-w-2xl">
        <DialogTitle>{isNew ? t("add") : t("editTitle", { code: v.code })}</DialogTitle>
        <form onSubmit={save} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label={t("code")}
            htmlFor="vc-code"
            required
            hint={t("codeHint")}
            error={errors.code}
          >
            <Input
              id="vc-code"
              value={v.code}
              disabled={!isNew}
              onChange={(e) => set("code", e.target.value.toUpperCase())}
            />
          </Field>
          <Field label={t("type")} htmlFor="vc-type">
            <NativeSelect id="vc-type" value={v.type} onChange={(e) => set("type", e.target.value)}>
              <option value="percent">{t("percent")}</option>
              <option value="amount">{t("amount")}</option>
            </NativeSelect>
          </Field>
          <Field label={t("discount")} htmlFor="vc-discount" required error={errors.discount}>
            <Input
              id="vc-discount"
              type="number"
              min={1}
              value={v.discount}
              onChange={(e) => set("discount", Number(e.target.value))}
            />
          </Field>
          <Field label={t("max")} htmlFor="vc-max" error={errors.maxDiscount}>
            <Input
              id="vc-max"
              type="number"
              min={1}
              value={v.maxDiscount ?? ""}
              onChange={(e) => set("maxDiscount", optNum(e.target.value))}
            />
          </Field>
          <Field label={t("validFrom")} htmlFor="vc-from" required error={errors.validFrom}>
            <Input
              id="vc-from"
              type="datetime-local"
              value={toLocal(v.validFrom)}
              onChange={(e) => e.target.value && set("validFrom", fromLocal(e.target.value))}
            />
          </Field>
          <Field
            label={t("validTo")}
            htmlFor="vc-to"
            required
            error={errors.validTo ?? errors.body}
          >
            <Input
              id="vc-to"
              type="datetime-local"
              value={toLocal(v.validTo)}
              onChange={(e) => e.target.value && set("validTo", fromLocal(e.target.value))}
            />
          </Field>
          <Field label={t("usageLimit")} htmlFor="vc-limit" error={errors.usageLimit}>
            <Input
              id="vc-limit"
              type="number"
              min={1}
              value={v.usageLimit ?? ""}
              onChange={(e) => set("usageLimit", optNum(e.target.value))}
            />
          </Field>
          <Field
            label={t("models")}
            htmlFor="vc-models"
            hint={t("modelsHint")}
            error={errors.modelSlugs}
          >
            <Input id="vc-models" value={models} onChange={(e) => setModels(e.target.value)} />
          </Field>
          <label className="flex items-center gap-3 text-sm text-ink sm:col-span-2">
            <Checkbox checked={v.active} onCheckedChange={(c) => set("active", c === true)} />
            {t("activeLabel")}
          </label>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <Button type="submit" loading={pending}>
              {ta("save")}
            </Button>
            <Button type="button" variant="secondary" onClick={() => onClose(false)}>
              {ta("cancel")}
            </Button>
            {!isNew && (
              <Button
                type="button"
                variant="ghost"
                className="ml-auto text-danger"
                onClick={remove}
              >
                <Trash2 className="size-4" aria-hidden />
                {ta("delete")}
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
