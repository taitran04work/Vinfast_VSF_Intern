"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { LOCATION_TYPES } from "@/components/locations/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import type { CatalogLocation, LocationType, Province } from "@/lib/catalog/types";
import {
  Cell,
  Empty,
  FilterSelect,
  Pager,
  SearchBox,
  Table,
  Toolbar,
  revalidateCatalog,
  useAdminQuery,
  useApiFeedback,
  type Page,
} from "./shared";

const EMPTY: CatalogLocation = {
  slug: "",
  type: "showroom_car",
  name: "",
  address: "",
  provinceCode: "",
  wardCode: null,
  lat: 21.0278,
  lng: 105.8342,
  phone: null,
  openHours: null,
};

/** Showroom, xưởng, trạm sạc: tìm, lọc, thêm, sửa, xoá (F-50). */
export function LocationsPanel({ provinces }: { provinces: Province[] }) {
  const t = useTranslations("Admin.locations");
  const tl = useTranslations("Locations.types");
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [province, setProvince] = useState("");
  const [editing, setEditing] = useState<{ loc: CatalogLocation; isNew: boolean } | null>(null);
  const { data, reload } = useAdminQuery<Page<CatalogLocation>>("/admin/locations", {
    page,
    q,
    type,
    province,
  });
  const provinceName = new Map(provinces.map((p) => [p.code, p.name]));
  const filter = (fn: (v: string) => void) => (v: string) => {
    fn(v);
    setPage(1);
  };

  return (
    <>
      <Toolbar>
        <SearchBox value={q} onChange={filter(setQ)} />
        <FilterSelect
          label={t("type")}
          value={type}
          onChange={filter(setType)}
          options={LOCATION_TYPES.map((x) => ({ value: x, label: tl(x) }))}
        />
        <FilterSelect
          label={t("province")}
          value={province}
          onChange={filter(setProvince)}
          options={provinces.map((p) => ({ value: p.code, label: p.name }))}
        />
        <Button
          size="sm"
          className="ml-auto"
          onClick={() => setEditing({ loc: { ...EMPTY }, isNew: true })}
        >
          <Plus className="size-4" aria-hidden />
          {t("add")}
        </Button>
      </Toolbar>
      <Table head={[t("name"), t("type"), t("province"), t("contact"), ""]}>
        {!data?.items.length ? (
          <Empty loading={!data} colSpan={5} />
        ) : (
          data.items.map((l) => (
            <tr key={l.slug}>
              <Cell className="font-medium text-ink">
                {l.name}
                <span className="block text-xs font-normal text-muted">{l.address}</span>
              </Cell>
              <Cell>{tl(l.type)}</Cell>
              <Cell>{provinceName.get(l.provinceCode) ?? l.provinceCode}</Cell>
              <Cell className="text-xs">
                {l.phone}
                {l.openHours && <span className="block text-muted">{l.openHours}</span>}
              </Cell>
              <Cell>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing({ loc: { ...l }, isNew: false })}
                >
                  <Pencil className="size-4" aria-hidden />
                  {t("edit")}
                </Button>
              </Cell>
            </tr>
          ))
        )}
      </Table>
      <Pager page={data} onPage={setPage} />
      {editing && (
        <LocationDialog
          initial={editing.loc}
          isNew={editing.isNew}
          provinces={provinces}
          onClose={async (changed) => {
            setEditing(null);
            if (changed) await reload();
          }}
        />
      )}
    </>
  );
}

function LocationDialog({
  initial,
  isNew,
  provinces,
  onClose,
}: {
  initial: CatalogLocation;
  isNew: boolean;
  provinces: Province[];
  onClose: (changed: boolean) => void;
}) {
  const t = useTranslations("Admin.locations");
  const ta = useTranslations("Admin");
  const tl = useTranslations("Locations.types");
  const feedback = useApiFeedback();
  const [loc, setLoc] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const set = <K extends keyof CatalogLocation>(k: K, v: CatalogLocation[K]) =>
    setLoc((prev) => ({ ...prev, [k]: v }));
  const optStr = (v: string) => (v.trim() === "" ? null : v);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await api(isNew ? "/admin/locations" : `/admin/locations/${loc.slug}`, {
      method: isNew ? "POST" : "PUT",
      json: loc,
    });
    setPending(false);
    const fields = feedback(res, ta("saved"));
    if (fields) return setErrors(fields);
    await revalidateCatalog();
    onClose(true);
  }

  async function remove() {
    if (!window.confirm(t("confirmDelete", { name: loc.name }))) return;
    const res = await api(`/admin/locations/${loc.slug}`, { method: "DELETE" });
    if (feedback(res, ta("deleted"))) return;
    await revalidateCatalog();
    onClose(true);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose(false)}>
      <DialogContent className="max-w-2xl">
        <DialogTitle>{isNew ? t("add") : t("editTitle")}</DialogTitle>
        <form onSubmit={save} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label={t("slug")} htmlFor="l-slug" required error={errors.slug}>
            <Input
              id="l-slug"
              value={loc.slug}
              disabled={!isNew}
              onChange={(e) => set("slug", e.target.value.toLowerCase())}
            />
          </Field>
          <Field label={t("type")} htmlFor="l-type" error={errors.type}>
            <NativeSelect
              id="l-type"
              value={loc.type}
              onChange={(e) => set("type", e.target.value as LocationType)}
            >
              {LOCATION_TYPES.map((x) => (
                <option key={x} value={x}>
                  {tl(x)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field
            label={t("name")}
            htmlFor="l-name"
            required
            error={errors.name}
            className="sm:col-span-2"
          >
            <Input id="l-name" value={loc.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field
            label={t("address")}
            htmlFor="l-address"
            required
            error={errors.address}
            className="sm:col-span-2"
          >
            <Input
              id="l-address"
              value={loc.address}
              onChange={(e) => set("address", e.target.value)}
            />
          </Field>
          <Field label={t("province")} htmlFor="l-province" required error={errors.provinceCode}>
            <NativeSelect
              id="l-province"
              value={loc.provinceCode}
              onChange={(e) => set("provinceCode", e.target.value)}
            >
              <option value="" disabled>
                {ta("choose")}
              </option>
              {provinces.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("phone")} htmlFor="l-phone" error={errors.phone}>
            <Input
              id="l-phone"
              value={loc.phone ?? ""}
              onChange={(e) => set("phone", optStr(e.target.value))}
            />
          </Field>
          <Field label={t("lat")} htmlFor="l-lat" required error={errors.lat}>
            <Input
              id="l-lat"
              type="number"
              step="any"
              value={loc.lat}
              onChange={(e) => set("lat", Number(e.target.value))}
            />
          </Field>
          <Field label={t("lng")} htmlFor="l-lng" required error={errors.lng}>
            <Input
              id="l-lng"
              type="number"
              step="any"
              value={loc.lng}
              onChange={(e) => set("lng", Number(e.target.value))}
            />
          </Field>
          <Field
            label={t("openHours")}
            htmlFor="l-hours"
            error={errors.openHours}
            className="sm:col-span-2"
          >
            <Input
              id="l-hours"
              value={loc.openHours ?? ""}
              onChange={(e) => set("openHours", optStr(e.target.value))}
            />
          </Field>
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
