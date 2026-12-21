"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import type { FeeConfig, LoanConfig, Province } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { revalidateCatalog, useAdminQuery, useApiFeedback } from "./shared";

/**
 * Biểu phí lăn bánh (`fees`) và gói vay (`loans`) dạng form. Cấu trúc giống data/catalog/fees.json, loans.json;
 * API (backend/app/catalog.py: FeeConfig, LoanConfig) kiểm tra lại trước khi lưu.
 * Mã ưu đãi và mã gói vay cố định vì nhãn của chúng nằm trong messages (Tools.onRoad, Tools.loan).
 */
export function SettingsPanel({ provinces }: { provinces: Province[] }) {
  const t = useTranslations("Admin.settings");
  const [tab, setTab] = useState<"fees" | "loans">("fees");
  return (
    <div className="flex flex-col gap-6">
      <div className="inline-flex w-fit gap-1 rounded-full border border-line bg-white p-1">
        {(["fees", "loans"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={tab === k}
            onClick={() => setTab(k)}
            className={cn(
              "rounded-full px-5 py-1.5 text-sm transition-colors",
              tab === k ? "bg-brand text-white" : "text-body hover:text-ink",
            )}
          >
            {t(`${k}.title`)}
          </button>
        ))}
      </div>
      {tab === "fees" ? (
        <SettingForm<FeeConfig> key="fees" settingKey="fees">
          {(value, update) => <FeesForm value={value} update={update} provinces={provinces} />}
        </SettingForm>
      ) : (
        <SettingForm<LoanConfig> key="loans" settingKey="loans">
          {(value, update) => <LoansForm value={value} update={update} />}
        </SettingForm>
      )}
    </div>
  );
}

/** Sửa bản nháp: hàm nhận bản sao để gán trực tiếp, rồi thay state bằng bản sao đó */
type Update<T> = (fn: (draft: T) => void) => void;

function SettingForm<T extends object>({
  settingKey,
  children,
}: {
  settingKey: "fees" | "loans";
  children: (value: T, update: Update<T>) => React.ReactNode;
}) {
  const t = useTranslations("Admin.settings");
  const ta = useTranslations("Admin");
  const feedback = useApiFeedback();
  const { data, reload } = useAdminQuery<T>(`/admin/settings/${settingKey}`, {});
  const [draft, setDraft] = useState<T>();
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const value = draft ?? data;

  if (!value) return <div className="h-96 animate-pulse rounded-sm bg-white" />;

  const update: Update<T> = (fn) => {
    const next = structuredClone(value);
    fn(next);
    setDraft(next);
  };

  async function save() {
    setPending(true);
    const res = await api(`/admin/settings/${settingKey}`, { method: "PUT", json: value });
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
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted">{t(`${settingKey}.hint`)}</p>
      {children(value, update)}
      {errors.length > 0 && (
        <ul role="alert" className="list-inside list-disc text-sm text-danger">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {/* Thanh lưu dính dưới màn hình để không phải cuộn xuống cuối form */}
      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <Button onClick={save} loading={pending} disabled={draft === undefined}>
          {ta("save")}
        </Button>
        {draft !== undefined && (
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setDraft(undefined);
                setErrors([]);
              }}
            >
              {t("reset")}
            </Button>
            <span className="text-sm text-muted">{t("unsaved")}</span>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Ô nhập dùng chung ---------- */

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-sm border border-line bg-white p-5">
      <h3 className="font-semibold text-ink">{title}</h3>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-4 flex flex-col gap-5">{children}</div>
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

const UNIT = { money: "₫", percent: "%", months: "monthsUnit" } as const;

/** Ô số kèm đơn vị. Tiền hiện dấu phân cách hàng nghìn khi không sửa. */
function NumberField({
  label,
  value,
  onChange,
  unit,
  hint,
}: {
  label?: string;
  value: number | undefined;
  onChange: (v: number) => void;
  unit: keyof typeof UNIT;
  hint?: string;
}) {
  const t = useTranslations("Admin.settings");
  const id = useId();
  // Đang sửa: giữ nguyên chuỗi người dùng gõ (vd. "0." khi nhập 0.5), chỉ định dạng khi rời ô
  const [text, setText] = useState<string | null>(null);
  const shown =
    text ??
    (value == null || Number.isNaN(value)
      ? ""
      : unit === "money"
        ? value.toLocaleString("vi-VN")
        : String(value));
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="relative">
        <Input
          id={id}
          inputMode="decimal"
          value={shown}
          onFocus={() => setText(value == null ? "" : String(value))}
          onBlur={() => setText(null)}
          onChange={(e) => {
            const raw = e.target.value.replace(",", ".").replace(/[^\d.]/g, "");
            setText(raw);
            const n = raw === "" ? 0 : Number(raw);
            if (!Number.isNaN(n)) onChange(n);
          }}
          className="h-11 pr-16 tabular-nums"
        />
        <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-sm text-muted">
          {unit === "months" ? t(UNIT.months) : UNIT[unit]}
        </span>
      </div>
    </Field>
  );
}

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id}>
      <Input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11"
      />
    </Field>
  );
}

const TYPES = ["car", "scooter"] as const;

function TypesField({
  value,
  onChange,
}: {
  value: ("car" | "scooter")[] | undefined;
  onChange: (v: ("car" | "scooter")[]) => void;
}) {
  const t = useTranslations("Admin.settings");
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-ink">{t("appliesTo")}</span>
      <div className="flex h-11 items-center gap-5">
        {TYPES.map((type) => (
          <CheckboxField
            key={type}
            id={`${id}-${type}`}
            label={t(`types.${type}`)}
            checked={value?.includes(type) ?? false}
            onCheckedChange={(on) =>
              onChange(
                TYPES.filter((x) => (x === type ? on === true : (value?.includes(x) ?? false))),
              )
            }
          />
        ))}
      </div>
    </div>
  );
}

/** Danh sách tỉnh dạng thẻ, thêm bằng ô chọn */
function ProvinceChips({
  label,
  hint,
  value,
  onChange,
  provinces,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (v: string[]) => void;
  provinces: Province[];
}) {
  const t = useTranslations("Admin.settings");
  const name = new Map(provinces.map((p) => [p.code, p.name]));
  return (
    <Field label={label} hint={hint}>
      <div className="flex flex-wrap items-center gap-2">
        {value.map((code) => (
          <span
            key={code}
            className="inline-flex items-center gap-1 rounded-full bg-surface py-1 pr-1 pl-3 text-sm text-ink"
          >
            {name.get(code) ?? code}
            <button
              type="button"
              aria-label={t("remove", { name: name.get(code) ?? code })}
              onClick={() => onChange(value.filter((c) => c !== code))}
              className="grid size-6 place-items-center rounded-full text-muted hover:bg-line hover:text-danger"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        ))}
        <div className="w-56">
          <NativeSelect
            aria-label={t("addProvince")}
            value=""
            onChange={(e) => e.target.value && onChange([...value, e.target.value])}
            className="h-9"
          >
            <option value="">+ {t("addProvince")}</option>
            {provinces
              .filter((p) => !value.includes(p.code))
              .map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
          </NativeSelect>
        </div>
      </div>
    </Field>
  );
}

/** Danh sách chữ cách nhau dấu phẩy: giữ nguyên chuỗi đang gõ, tách khi rời ô */
function ListField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const split = (s: string) =>
    s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <Input
        id={id}
        value={text ?? value.join(", ")}
        onFocus={() => setText(value.join(", "))}
        onBlur={() => setText(null)}
        onChange={(e) => {
          setText(e.target.value);
          onChange(split(e.target.value));
        }}
        className="h-11"
      />
    </Field>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center rounded-sm text-muted transition-colors hover:bg-danger/10 hover:text-danger"
    >
      <Trash2 className="size-4" aria-hidden />
    </button>
  );
}

/* ---------- Biểu phí lăn bánh ---------- */

function FeesForm({
  value: v,
  update,
  provinces,
}: {
  value: FeeConfig;
  update: Update<FeeConfig>;
  provinces: Province[];
}) {
  const t = useTranslations("Admin.settings.feeForm");
  const ts = useTranslations("Admin.settings");
  const tp = useTranslations("Tools.onRoad");
  const name = new Map(provinces.map((p) => [p.code, p.name]));
  const byProvince = Object.entries(v.car.registrationTax.byProvince);
  const plate = v.scooter.plateFee;
  const million = (n: number) => `${(n / 1_000_000).toLocaleString("vi-VN")} ${t("millionShort")}`;
  const bracketLabel = (i: number) =>
    i === 0
      ? t("bracketUnder", { price: million(plate.brackets[0]!) })
      : i === plate.brackets.length
        ? t("bracketOver", { price: million(plate.brackets[i - 1]!) })
        : `${million(plate.brackets[i - 1]!)} – ${million(plate.brackets[i]!)}`;

  return (
    <>
      <Section title={t("general")}>
        <Grid>
          <DateField
            label={ts("asOf")}
            value={v.asOf}
            onChange={(x) => update((d) => void (d.asOf = x))}
          />
        </Grid>
      </Section>

      <Section title={t("carTax")} hint={t("carTaxHint")}>
        <Grid>
          <NumberField
            label={t("evRate")}
            unit="percent"
            value={v.car.registrationTax.evRate}
            onChange={(x) => update((d) => void (d.car.registrationTax.evRate = x))}
          />
          <DateField
            label={t("evUntil")}
            value={v.car.registrationTax.evUntil}
            onChange={(x) => update((d) => void (d.car.registrationTax.evUntil = x))}
          />
          <NumberField
            label={t("standardRate")}
            unit="percent"
            hint={t("standardRateHint")}
            value={v.car.registrationTax.standardRate}
            onChange={(x) => update((d) => void (d.car.registrationTax.standardRate = x))}
          />
        </Grid>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-ink">{t("byProvince")}</span>
          {byProvince.map(([code, rate]) => (
            <div key={code} className="flex items-center gap-3">
              <span className="w-56 text-sm text-body">{name.get(code) ?? code}</span>
              <div className="w-40">
                <NumberField
                  unit="percent"
                  value={rate}
                  onChange={(x) => update((d) => void (d.car.registrationTax.byProvince[code] = x))}
                />
              </div>
              <RemoveButton
                label={ts("remove", { name: name.get(code) ?? code })}
                onClick={() => update((d) => void delete d.car.registrationTax.byProvince[code])}
              />
            </div>
          ))}
          <div className="w-56">
            <NativeSelect
              aria-label={ts("addProvince")}
              value=""
              onChange={(e) => {
                const code = e.target.value;
                if (code)
                  update(
                    (d) =>
                      void (d.car.registrationTax.byProvince[code] =
                        d.car.registrationTax.standardRate),
                  );
              }}
              className="h-9"
            >
              <option value="">+ {ts("addProvince")}</option>
              {provinces
                .filter((p) => !(p.code in v.car.registrationTax.byProvince))
                .map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
            </NativeSelect>
          </div>
        </div>
      </Section>

      <Section title={t("carFees")}>
        <Grid>
          {(["areaI", "areaII", "areaIII"] as const).map((area) => (
            <NumberField
              key={area}
              label={t("plateFee", { area: t(`areas.${area}`) })}
              unit="money"
              value={v.car.plateFee[area]}
              onChange={(x) => update((d) => void (d.car.plateFee[area] = x))}
            />
          ))}
          <NumberField
            label={t("roadPassenger")}
            unit="money"
            value={v.car.roadFeePerYear.passenger}
            onChange={(x) => update((d) => void (d.car.roadFeePerYear.passenger = x))}
          />
          <NumberField
            label={t("roadCargo")}
            unit="money"
            value={v.car.roadFeePerYear.cargo}
            onChange={(x) => update((d) => void (d.car.roadFeePerYear.cargo = x))}
          />
          {(["under6Seats", "from6To11Seats", "cargo"] as const).map((k) => (
            <NumberField
              key={k}
              label={t(`insurance.${k}`)}
              unit="money"
              value={v.car.insurancePerYear[k]}
              onChange={(x) => update((d) => void (d.car.insurancePerYear[k] = x))}
            />
          ))}
          <NumberField
            label={t("inspectionFee")}
            unit="money"
            value={v.car.inspectionFee}
            onChange={(x) => update((d) => void (d.car.inspectionFee = x))}
          />
          <NumberField
            label={t("otherFees")}
            unit="money"
            value={v.car.otherFees}
            onChange={(x) => update((d) => void (d.car.otherFees = x))}
          />
        </Grid>
        <ListField
          label={t("cargoSegments")}
          hint={t("cargoSegmentsHint")}
          value={v.car.cargoSegments}
          onChange={(x) => update((d) => void (d.car.cargoSegments = x))}
        />
      </Section>

      <Section title={t("scooter")}>
        <Grid>
          <NumberField
            label={t("scooterTaxAreaI")}
            unit="percent"
            value={v.scooter.registrationTax.areaIRate}
            onChange={(x) => update((d) => void (d.scooter.registrationTax.areaIRate = x))}
          />
          <NumberField
            label={t("scooterTaxOther")}
            unit="percent"
            value={v.scooter.registrationTax.standardRate}
            onChange={(x) => update((d) => void (d.scooter.registrationTax.standardRate = x))}
          />
          <NumberField
            label={t("roadScooter")}
            unit="money"
            value={v.scooter.roadFeePerYear}
            onChange={(x) => update((d) => void (d.scooter.roadFeePerYear = x))}
          />
          <NumberField
            label={t("insurance.scooter")}
            unit="money"
            value={v.scooter.insurancePerYear}
            onChange={(x) => update((d) => void (d.scooter.insurancePerYear = x))}
          />
          <NumberField
            label={t("inspectionFee")}
            unit="money"
            value={v.scooter.inspectionFee}
            onChange={(x) => update((d) => void (d.scooter.inspectionFee = x))}
          />
          <NumberField
            label={t("otherFees")}
            unit="money"
            value={v.scooter.otherFees}
            onChange={(x) => update((d) => void (d.scooter.otherFees = x))}
          />
        </Grid>

        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium text-ink">{t("scooterPlate")}</span>
          <p className="text-sm text-muted">{t("scooterPlateHint")}</p>
          <div className="flex flex-wrap items-end gap-3">
            {plate.brackets.map((b, i) => (
              <div key={i} className="w-48">
                <NumberField
                  label={t("bracket", { n: i + 1 })}
                  unit="money"
                  value={b}
                  onChange={(x) => update((d) => void (d.scooter.plateFee.brackets[i] = x))}
                />
              </div>
            ))}
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                update((d) => {
                  const p = d.scooter.plateFee;
                  p.brackets.push((p.brackets.at(-1) ?? 0) + 10_000_000);
                  for (const a of ["areaI", "areaII", "areaIII"] as const)
                    p[a].push(p[a].at(-1) ?? 0);
                })
              }
            >
              <Plus aria-hidden />
              {t("addBracket")}
            </Button>
            {plate.brackets.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  update((d) => {
                    const p = d.scooter.plateFee;
                    p.brackets.pop();
                    for (const a of ["areaI", "areaII", "areaIII"] as const) p[a].pop();
                  })
                }
              >
                {t("removeBracket")}
              </Button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-2 pr-3 font-medium" />
                  {plate.areaI.map((_, i) => (
                    <th key={i} className="py-2 pr-3 font-medium">
                      {bracketLabel(i)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(["areaI", "areaII", "areaIII"] as const).map((area) => (
                  <tr key={area}>
                    <th className="py-1 pr-3 text-left font-medium text-ink">
                      {t(`areas.${area}`)}
                    </th>
                    {plate[area].map((amount, i) => (
                      <td key={i} className="py-1 pr-3">
                        <NumberField
                          unit="money"
                          value={amount}
                          onChange={(x) => update((d) => void (d.scooter.plateFee[area][i] = x))}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section title={t("areasTitle")} hint={t("areasHint")}>
        {(["areaI", "areaII"] as const).map((area) => (
          <ProvinceChips
            key={area}
            label={t(`areas.${area}`)}
            provinces={provinces}
            value={v.areas[area]}
            onChange={(x) => update((d) => void (d.areas[area] = x))}
          />
        ))}
      </Section>

      <Section title={t("promotions")}>
        <span className="text-sm font-medium text-ink">{tp("vinclub")}</span>
        <Grid>
          {v.promotions.vinclub.map((tier, i) => (
            <NumberField
              key={tier.code}
              label={tp(`vinclubTier.${tier.code}` as "vinclubTier.gold")}
              unit="percent"
              value={tier.percent}
              onChange={(x) => update((d) => void (d.promotions.vinclub[i]!.percent = x))}
            />
          ))}
        </Grid>
        {v.promotions.programs.map((p, i) => (
          <div key={p.code} className="border-t border-line pt-4">
            <span className="text-sm font-medium text-ink">
              {tp(`program.${p.code}` as "program.greenSwitch")}
            </span>
            <div className="mt-3">
              <Grid>
                {p.percent != null ? (
                  <NumberField
                    label={t("discountPercent")}
                    unit="percent"
                    value={p.percent}
                    onChange={(x) => update((d) => void (d.promotions.programs[i]!.percent = x))}
                  />
                ) : (
                  <NumberField
                    label={t("discountAmount")}
                    unit="money"
                    value={p.amount}
                    onChange={(x) => update((d) => void (d.promotions.programs[i]!.amount = x))}
                  />
                )}
                <TypesField
                  value={p.types}
                  onChange={(x) => update((d) => void (d.promotions.programs[i]!.types = x))}
                />
              </Grid>
            </div>
          </div>
        ))}
      </Section>
    </>
  );
}

/* ---------- Gói vay ---------- */

const TERM_OPTIONS = [6, 12, 18, 24, 36, 48, 60, 72, 84, 96, 108, 120];

/** Mã ngân hàng từ tên: "MB Bank" -> "mb-bank" */
const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function LoansForm({ value: v, update }: { value: LoanConfig; update: Update<LoanConfig> }) {
  const t = useTranslations("Admin.settings.loanForm");
  const ts = useTranslations("Admin.settings");
  const tl = useTranslations("Tools.loan");
  const id = useId();

  return (
    <>
      <Section title={t("general")}>
        <Grid>
          <DateField
            label={ts("asOf")}
            value={v.asOf}
            onChange={(x) => update((d) => void (d.asOf = x))}
          />
          <NumberField
            label={t("minDown")}
            unit="percent"
            value={v.minDownPaymentPercent}
            onChange={(x) => update((d) => void (d.minDownPaymentPercent = x))}
          />
          <NumberField
            label={t("maxDown")}
            unit="percent"
            value={v.maxDownPaymentPercent}
            onChange={(x) => update((d) => void (d.maxDownPaymentPercent = x))}
          />
          <NumberField
            label={t("downStep")}
            unit="percent"
            value={v.downPaymentStep}
            onChange={(x) => update((d) => void (d.downPaymentStep = x))}
          />
        </Grid>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-ink">{t("terms")}</span>
          <div className="flex flex-wrap gap-2">
            {TERM_OPTIONS.map((m) => {
              const on = v.terms.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    update(
                      (d) =>
                        void (d.terms = on
                          ? d.terms.filter((x) => x !== m)
                          : [...d.terms, m].sort((a, b) => a - b)),
                    )
                  }
                  className={cn(
                    "min-h-9 rounded-full border px-4 text-sm transition-colors",
                    on
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-white text-body hover:border-line-strong",
                  )}
                >
                  {t("termMonths", { n: m })}
                </button>
              );
            })}
          </div>
        </div>
      </Section>

      <Section title={t("banks")} hint={t("banksHint")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-2 pr-3 font-medium">{t("bankName")}</th>
                <th className="py-2 pr-3 font-medium">{t("rate")}</th>
                <th className="py-2 pr-3 font-medium">{t("fixedMonths")}</th>
                <th className="py-2 pr-3 font-medium">{t("floatingRate")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {v.banks.map((b, i) => (
                <tr key={i}>
                  <td className="py-1 pr-3">
                    <Input
                      id={`${id}-bank-${i}`}
                      aria-label={t("bankName")}
                      value={b.name}
                      onChange={(e) =>
                        update((d) => {
                          const bank = d.banks[i]!;
                          // Ngân hàng mới thêm: mã đi theo tên; ngân hàng có sẵn giữ mã cũ
                          if (!bank.code || bank.code === slugify(bank.name))
                            bank.code = slugify(e.target.value);
                          bank.name = e.target.value;
                        })
                      }
                      className="h-11"
                    />
                  </td>
                  <td className="w-36 py-1 pr-3">
                    <NumberField
                      unit="percent"
                      value={b.rate}
                      onChange={(x) => update((d) => void (d.banks[i]!.rate = x))}
                    />
                  </td>
                  <td className="w-36 py-1 pr-3">
                    <NumberField
                      unit="months"
                      value={b.fixedMonths}
                      onChange={(x) => update((d) => void (d.banks[i]!.fixedMonths = x))}
                    />
                  </td>
                  <td className="w-36 py-1 pr-3">
                    <NumberField
                      unit="percent"
                      value={b.floatingRate}
                      onChange={(x) => update((d) => void (d.banks[i]!.floatingRate = x))}
                    />
                  </td>
                  <td className="w-12 py-1">
                    {v.banks.length > 1 && (
                      <RemoveButton
                        label={ts("remove", { name: b.name })}
                        onClick={() => update((d) => void d.banks.splice(i, 1))}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="w-fit"
          onClick={() =>
            update(
              (d) =>
                void d.banks.push({
                  code: "",
                  name: "",
                  rate: 8,
                  fixedMonths: 12,
                  floatingRate: 10,
                }),
            )
          }
        >
          <Plus aria-hidden />
          {t("addBank")}
        </Button>
      </Section>

      <Section title={t("packages")}>
        {v.packages.map((p, i) => (
          <div key={p.code} className={cn(i > 0 && "border-t border-line pt-4")}>
            <span className="text-sm font-medium text-ink">
              {tl(`packages.${p.code}` as "packages.standard")}
            </span>
            <div className="mt-3">
              <Grid>
                <NumberField
                  label={t("maxTerm")}
                  unit="months"
                  value={p.maxTermMonths}
                  onChange={(x) => update((d) => void (d.packages[i]!.maxTermMonths = x))}
                />
                {p.customerRate != null && (
                  <NumberField
                    label={t("customerRate")}
                    unit="percent"
                    value={p.customerRate}
                    onChange={(x) => update((d) => void (d.packages[i]!.customerRate = x))}
                  />
                )}
                {p.supportMonths != null && (
                  <NumberField
                    label={t("supportMonths")}
                    unit="months"
                    value={p.supportMonths}
                    onChange={(x) => update((d) => void (d.packages[i]!.supportMonths = x))}
                  />
                )}
                <TypesField
                  value={p.types}
                  onChange={(x) => update((d) => void (d.packages[i]!.types = x))}
                />
              </Grid>
            </div>
          </div>
        ))}
      </Section>
    </>
  );
}
