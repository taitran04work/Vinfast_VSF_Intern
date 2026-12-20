"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import type {
  CatalogBattery,
  CatalogColor,
  CatalogVariant,
  CatalogVehicle,
  VehicleGroup,
  VehicleType,
} from "@/lib/catalog/types";
import { formatVnd } from "@/lib/format";
import {
  Cell,
  Empty,
  Table,
  Toolbar,
  revalidateCatalog,
  useAdminQuery,
  useApiFeedback,
} from "./shared";

type VehicleRow = { vehicle: CatalogVehicle; inUse: boolean };

const TYPES: VehicleType[] = ["car", "scooter", "bus"];
const GROUPS: VehicleGroup[] = ["personal", "service", "ice", "premium", "mid", "basic"];

const EMPTY: CatalogVehicle = {
  slug: "",
  name: "",
  type: "car",
  group: "personal",
  segment: null,
  seats: 5,
  seatsLabel: null,
  rangeKm: null,
  rangeStandard: null,
  basePrice: 0,
  depositAmount: 0,
  image: null,
  order: 99,
  active: true,
  variants: [{ slug: "tieu-chuan", name: "Tiêu chuẩn", price: 0 }],
  colors: [
    { slug: "trang", name: "Trắng", hex: "#FFFFFF", tier: "basic", surcharge: 0, type: "exterior" },
  ],
  batteryOptions: [],
  specs: {},
};

/** Danh sách xe và trình sửa (giá, phiên bản, màu, pin, ẩn/hiện). */
export function VehiclesPanel() {
  const t = useTranslations("Admin.vehicles");
  const { data, reload } = useAdminQuery<VehicleRow[]>("/admin/vehicles", {});
  const [editing, setEditing] = useState<{ vehicle: CatalogVehicle; isNew: boolean } | null>(null);
  const [type, setType] = useState<VehicleType | "">("");

  if (editing) {
    return (
      <VehicleEditor
        initial={editing.vehicle}
        isNew={editing.isNew}
        onClose={async (changed) => {
          setEditing(null);
          if (changed) await reload();
        }}
      />
    );
  }

  const rows = (data ?? []).filter((r) => !type || r.vehicle.type === type);
  return (
    <>
      <Toolbar>
        <NativeSelect
          aria-label={t("type")}
          value={type}
          onChange={(e) => setType(e.target.value as VehicleType | "")}
          className="h-10 w-48"
        >
          <option value="">{t("allTypes")}</option>
          {TYPES.map((x) => (
            <option key={x} value={x}>
              {t(`types.${x}`)}
            </option>
          ))}
        </NativeSelect>
        <Button
          size="sm"
          className="ml-auto"
          onClick={() => setEditing({ vehicle: structuredClone(EMPTY), isNew: true })}
        >
          <Plus className="size-4" aria-hidden />
          {t("add")}
        </Button>
      </Toolbar>
      <Table
        head={[t("name"), t("type"), t("priceFrom"), t("variants"), t("colors"), t("active"), ""]}
      >
        {!rows.length ? (
          <Empty loading={!data} colSpan={7} />
        ) : (
          rows.map(({ vehicle: v, inUse }) => (
            <tr key={v.slug}>
              <Cell className="font-medium text-ink">
                {v.name}
                <span className="block text-xs font-normal text-muted">{v.slug}</span>
              </Cell>
              <Cell>
                {t(`types.${v.type}`)} · {t(`groups.${v.group}`)}
              </Cell>
              <Cell>{formatVnd(v.basePrice)}</Cell>
              <Cell>{v.variants.length}</Cell>
              <Cell>{v.colors.length}</Cell>
              <Cell>
                <Badge tone={v.active ? "success" : "neutral"}>
                  {v.active ? t("onSale") : t("hidden")}
                </Badge>
                {inUse && <span className="block text-xs text-muted">{t("inUse")}</span>}
              </Cell>
              <Cell>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing({ vehicle: structuredClone(v), isNew: false })}
                >
                  <Pencil className="size-4" aria-hidden />
                  {t("edit")}
                </Button>
              </Cell>
            </tr>
          ))
        )}
      </Table>
    </>
  );
}

const num = (v: string) => (v === "" ? 0 : Number(v));
const optNum = (v: string) => (v === "" ? null : Number(v));
const optStr = (v: string) => (v.trim() === "" ? null : v);

function move<T>(list: T[], i: number, d: -1 | 1): T[] {
  const next = [...list];
  const j = i + d;
  if (j < 0 || j >= next.length) return list;
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

function VehicleEditor({
  initial,
  isNew,
  onClose,
}: {
  initial: CatalogVehicle;
  isNew: boolean;
  onClose: (changed: boolean) => void;
}) {
  const t = useTranslations("Admin.vehicles");
  const ta = useTranslations("Admin");
  const feedback = useApiFeedback();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const set = <K extends keyof CatalogVehicle>(key: K, value: CatalogVehicle[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  const setVariant = (i: number, patch: Partial<CatalogVariant>) =>
    set(
      "variants",
      v.variants.map((x, j) => (j === i ? { ...x, ...patch } : x)),
    );
  const setColor = (i: number, patch: Partial<CatalogColor>) =>
    set(
      "colors",
      v.colors.map((x, j) => (j === i ? { ...x, ...patch } : x)),
    );
  const battery = (kind: CatalogBattery["kind"]) => v.batteryOptions.find((b) => b.kind === kind);
  const setBattery = (kind: CatalogBattery["kind"], delta: number | null) => {
    const rest = v.batteryOptions.filter((b) => b.kind !== kind);
    set("batteryOptions", delta === null ? rest : [...rest, { kind, priceDelta: delta }]);
  };

  async function save() {
    setPending(true);
    const res = await api<VehicleRow>(isNew ? "/admin/vehicles" : `/admin/vehicles/${v.slug}`, {
      method: isNew ? "POST" : "PUT",
      json: v,
    });
    const fields = feedback(res, ta("saved"));
    setPending(false);
    if (fields) {
      setErrors(fields);
      return;
    }
    if (!(await revalidateCatalog())) toast.warning(ta("revalidateFailed"));
    onClose(true);
  }

  async function remove() {
    if (!window.confirm(t("confirmDelete", { name: v.name }))) return;
    const res = await api(`/admin/vehicles/${v.slug}`, { method: "DELETE" });
    if (feedback(res, ta("deleted"))) return;
    await revalidateCatalog();
    onClose(true);
  }

  const err = (k: string) => errors[k];
  const section = "flex flex-col gap-4 rounded-sm border border-line p-5";
  const small = "h-10 text-sm";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold text-ink">
          {isNew ? t("add") : t("editTitle", { name: initial.name })}
        </h2>
        {errors.body && <p className="text-sm text-danger">{errors.body}</p>}
      </div>

      <fieldset className={section}>
        <legend className="px-1 font-semibold text-ink">{t("basics")}</legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            label={t("slug")}
            htmlFor="v-slug"
            required
            hint={t("slugHint")}
            error={err("slug")}
          >
            <Input
              id="v-slug"
              value={v.slug}
              disabled={!isNew}
              onChange={(e) => set("slug", e.target.value.toLowerCase())}
            />
          </Field>
          <Field label={t("name")} htmlFor="v-name" required error={err("name")}>
            <Input id="v-name" value={v.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label={t("type")} htmlFor="v-type">
            <NativeSelect
              id="v-type"
              value={v.type}
              onChange={(e) => set("type", e.target.value as VehicleType)}
            >
              {TYPES.map((x) => (
                <option key={x} value={x}>
                  {t(`types.${x}`)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("group")} htmlFor="v-group">
            <NativeSelect
              id="v-group"
              value={v.group}
              onChange={(e) => set("group", e.target.value as VehicleGroup)}
            >
              {GROUPS.map((x) => (
                <option key={x} value={x}>
                  {t(`groups.${x}`)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("basePrice")} htmlFor="v-base" required error={err("basePrice")}>
            <Input
              id="v-base"
              type="number"
              min={0}
              value={v.basePrice}
              onChange={(e) => set("basePrice", num(e.target.value))}
            />
          </Field>
          <Field label={t("deposit")} htmlFor="v-deposit" required error={err("depositAmount")}>
            <Input
              id="v-deposit"
              type="number"
              min={0}
              value={v.depositAmount}
              onChange={(e) => set("depositAmount", num(e.target.value))}
            />
          </Field>
          <Field label={t("segment")} htmlFor="v-segment">
            <Input
              id="v-segment"
              value={v.segment ?? ""}
              onChange={(e) => set("segment", optStr(e.target.value))}
            />
          </Field>
          <Field label={t("seats")} htmlFor="v-seats" error={err("seats")}>
            <Input
              id="v-seats"
              type="number"
              min={1}
              value={v.seats}
              onChange={(e) => set("seats", num(e.target.value))}
            />
          </Field>
          <Field label={t("rangeKm")} htmlFor="v-range" error={err("rangeKm")}>
            <Input
              id="v-range"
              type="number"
              min={0}
              value={v.rangeKm ?? ""}
              onChange={(e) => set("rangeKm", optNum(e.target.value))}
            />
          </Field>
          <Field label={t("rangeStandard")} htmlFor="v-std">
            <Input
              id="v-std"
              value={v.rangeStandard ?? ""}
              onChange={(e) => set("rangeStandard", optStr(e.target.value))}
            />
          </Field>
          <Field label={t("order")} htmlFor="v-order" hint={t("orderHint")}>
            <Input
              id="v-order"
              type="number"
              value={v.order}
              onChange={(e) => set("order", num(e.target.value))}
            />
          </Field>
          <Field label={t("image")} htmlFor="v-image" error={err("image")}>
            <Input
              id="v-image"
              value={v.image ?? ""}
              placeholder="/images/vinfast/..."
              onChange={(e) => set("image", optStr(e.target.value))}
            />
          </Field>
        </div>
        <label className="flex items-center gap-3 text-sm text-ink">
          <Checkbox checked={v.active} onCheckedChange={(c) => set("active", c === true)} />
          {t("activeLabel")}
        </label>
      </fieldset>

      <fieldset className={section}>
        <legend className="px-1 font-semibold text-ink">{t("variants")}</legend>
        {err("variants") && <p className="text-sm text-danger">{err("variants")}</p>}
        {v.variants.map((x, i) => (
          <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_1.5fr_1fr_auto]">
            <Input
              aria-label={t("slug")}
              className={small}
              value={x.slug}
              placeholder={t("slug")}
              onChange={(e) => setVariant(i, { slug: e.target.value.toLowerCase() })}
            />
            <Input
              aria-label={t("name")}
              className={small}
              value={x.name}
              placeholder={t("name")}
              onChange={(e) => setVariant(i, { name: e.target.value })}
            />
            <Input
              aria-label={t("price")}
              className={small}
              type="number"
              min={0}
              value={x.price}
              onChange={(e) => setVariant(i, { price: num(e.target.value) })}
            />
            <RowActions
              onUp={() => set("variants", move(v.variants, i, -1))}
              onDown={() => set("variants", move(v.variants, i, 1))}
              onRemove={() =>
                set(
                  "variants",
                  v.variants.filter((_, j) => j !== i),
                )
              }
            />
          </div>
        ))}
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() =>
            set("variants", [...v.variants, { slug: "", name: "", price: v.basePrice }])
          }
        >
          <Plus className="size-4" aria-hidden />
          {t("addVariant")}
        </Button>
      </fieldset>

      <fieldset className={section}>
        <legend className="px-1 font-semibold text-ink">{t("colors")}</legend>
        {err("colors") && <p className="text-sm text-danger">{err("colors")}</p>}
        {v.colors.map((c, i) => (
          <div
            key={i}
            className="grid items-center gap-3 sm:grid-cols-[1fr_1.3fr_auto_7rem_7rem_8rem_auto]"
          >
            <Input
              aria-label={t("slug")}
              className={small}
              value={c.slug}
              placeholder={t("slug")}
              onChange={(e) => setColor(i, { slug: e.target.value.toLowerCase() })}
            />
            <Input
              aria-label={t("name")}
              className={small}
              value={c.name}
              placeholder={t("name")}
              onChange={(e) => setColor(i, { name: e.target.value })}
            />
            <input
              type="color"
              aria-label={t("hex")}
              value={c.hex}
              onChange={(e) => setColor(i, { hex: e.target.value.toUpperCase() })}
              className="h-10 w-12 cursor-pointer rounded-sm border border-line bg-white"
            />
            <NativeSelect
              aria-label={t("colorType")}
              className={small}
              value={c.type}
              onChange={(e) => setColor(i, { type: e.target.value as CatalogColor["type"] })}
            >
              <option value="exterior">{t("exterior")}</option>
              <option value="interior">{t("interior")}</option>
            </NativeSelect>
            <NativeSelect
              aria-label={t("tier")}
              className={small}
              value={c.tier}
              onChange={(e) => setColor(i, { tier: e.target.value as CatalogColor["tier"] })}
            >
              <option value="basic">{t("basic")}</option>
              <option value="premium">{t("premium")}</option>
            </NativeSelect>
            <Input
              aria-label={t("surcharge")}
              className={small}
              type="number"
              min={0}
              value={c.surcharge}
              onChange={(e) => setColor(i, { surcharge: num(e.target.value) })}
            />
            <RowActions
              onUp={() => set("colors", move(v.colors, i, -1))}
              onDown={() => set("colors", move(v.colors, i, 1))}
              onRemove={() =>
                set(
                  "colors",
                  v.colors.filter((_, j) => j !== i),
                )
              }
            />
          </div>
        ))}
        <p className="text-xs text-muted">{t("colorsHint")}</p>
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() =>
            set("colors", [
              ...v.colors,
              { slug: "", name: "", hex: "#000000", tier: "basic", surcharge: 0, type: "exterior" },
            ])
          }
        >
          <Plus className="size-4" aria-hidden />
          {t("addColor")}
        </Button>
      </fieldset>

      <fieldset className={section}>
        <legend className="px-1 font-semibold text-ink">{t("battery")}</legend>
        {err("batteryOptions") && <p className="text-sm text-danger">{err("batteryOptions")}</p>}
        <p className="text-xs text-muted">{t("batteryHint")}</p>
        {(["included", "rental"] as const).map((kind) => {
          const b = battery(kind);
          return (
            <div key={kind} className="flex flex-wrap items-center gap-3">
              <label className="flex w-56 items-center gap-3 text-sm text-ink">
                <Checkbox
                  checked={!!b}
                  onCheckedChange={(on) => setBattery(kind, on === true ? 0 : null)}
                />
                {t(`batteryKinds.${kind}`)}
              </label>
              {b && (
                <Input
                  aria-label={t("priceDelta")}
                  className={`${small} w-48`}
                  type="number"
                  value={b.priceDelta}
                  onChange={(e) => setBattery(kind, num(e.target.value))}
                />
              )}
            </div>
          );
        })}
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <Button onClick={save} loading={pending}>
          {ta("save")}
        </Button>
        <Button variant="secondary" onClick={() => onClose(false)}>
          {ta("cancel")}
        </Button>
        {!isNew && (
          <Button variant="ghost" className="ml-auto text-danger" onClick={remove}>
            <Trash2 className="size-4" aria-hidden />
            {ta("delete")}
          </Button>
        )}
      </div>
    </div>
  );
}

function RowActions({
  onUp,
  onDown,
  onRemove,
}: {
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
}) {
  const t = useTranslations("Admin");
  return (
    <div className="flex gap-1">
      <Button variant="ghost" size="icon" onClick={onUp} aria-label={t("moveUp")}>
        <ArrowUp className="size-4" aria-hidden />
      </Button>
      <Button variant="ghost" size="icon" onClick={onDown} aria-label={t("moveDown")}>
        <ArrowDown className="size-4" aria-hidden />
      </Button>
      <Button variant="ghost" size="icon" onClick={onRemove} aria-label={t("delete")}>
        <Trash2 className="size-4 text-danger" aria-hidden />
      </Button>
    </div>
  );
}
