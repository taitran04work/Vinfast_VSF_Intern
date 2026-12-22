"use client";

import { useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/input";
import { SwatchGroup } from "@/components/ui/swatch";
import { vehicles3D } from "@/data/vehicles-3d";
import type { CatalogVehicle } from "@/lib/catalog/types";
import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Battery = "included" | "rental";
export type VehicleSel = { model: string; variant: string; exterior: string; battery: Battery };

/** Lựa chọn mặc định của một xe: phiên bản đầu, màu ngoại thất đầu, mua kèm pin */
export function defaultSel(m: CatalogVehicle): VehicleSel {
  return {
    model: m.slug,
    variant: m.variants[0]?.slug ?? "",
    exterior: m.colors.find((c) => c.type === "exterior")?.slug ?? "",
    battery: "included",
  };
}

/**
 * Giá niêm yết theo lựa chọn: phiên bản + phụ phí màu + chênh lệch pin, cùng công thức với
 * previewPrice trong lib/catalog và API. Không import previewPrice để bundle client không kéo cả
 * file danh mục (địa điểm, biểu phí…) vào.
 */
export function selPrice(models: CatalogVehicle[], sel: VehicleSel): number {
  const m = models.find((x) => x.slug === sel.model);
  if (!m) return 0;
  const variant = m.variants.find((v) => v.slug === sel.variant);
  const color = m.colors.find((c) => c.type === "exterior" && c.slug === sel.exterior);
  const battery = m.batteryOptions.find((b) => b.kind === sel.battery);
  return (variant?.price ?? m.basePrice) + (color?.surcharge ?? 0) + (battery?.priceDelta ?? 0);
}

/**
 * Bộ chọn dòng xe → phiên bản → pin → màu dùng chung cho hai công cụ dự toán (F-25, F-26).
 * Đổi dòng xe thì đặt lại phiên bản, màu, pin về mặc định của xe đó.
 */
export function VehicleFields({
  models,
  value,
  onChange,
  showColor = true,
}: {
  models: CatalogVehicle[];
  value: VehicleSel;
  onChange: (sel: VehicleSel) => void;
  showColor?: boolean;
}) {
  const t = useTranslations("Tools");
  const locale = useLocale() as "vi" | "en";
  const id = useId();
  const model = models.find((m) => m.slug === value.model) ?? models[0];
  const cars = models.filter((m) => m.type === "car");
  const scooters = models.filter((m) => m.type !== "car");
  const option = (m: CatalogVehicle) => (
    <option key={m.slug} value={m.slug}>
      {m.name}
    </option>
  );
  const mixed = cars.length > 0 && scooters.length > 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t("model")} htmlFor={`${id}-model`}>
        <NativeSelect
          id={`${id}-model`}
          value={model.slug}
          onChange={(e) => {
            const next = models.find((m) => m.slug === e.target.value);
            if (next) onChange(defaultSel(next));
          }}
        >
          {mixed ? (
            <>
              <optgroup label={t("cars")}>{cars.map(option)}</optgroup>
              <optgroup label={t("scooters")}>{scooters.map(option)}</optgroup>
            </>
          ) : (
            models.map(option)
          )}
        </NativeSelect>
      </Field>
      <Field label={t("variant")} htmlFor={`${id}-variant`}>
        <NativeSelect
          id={`${id}-variant`}
          value={value.variant}
          disabled={model.variants.length < 2}
          onChange={(e) => onChange({ ...value, variant: e.target.value })}
        >
          {model.variants.map((v) => (
            <option key={v.slug} value={v.slug}>
              {v.name} · {formatVnd(v.price, locale)}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {model.batteryOptions.length > 0 && (
        <Field label={t("battery")} htmlFor={`${id}-battery`}>
          <NativeSelect
            id={`${id}-battery`}
            value={value.battery}
            onChange={(e) => onChange({ ...value, battery: e.target.value as Battery })}
          >
            {model.batteryOptions.map((b) => (
              <option key={b.kind} value={b.kind}>
                {t(`batteryKind.${b.kind}`)}
                {b.priceDelta ? ` (${formatVnd(b.priceDelta, locale)})` : ""}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      {showColor && (
        <ColorField model={model} value={value} onChange={onChange} className="sm:col-span-2" />
      )}
    </div>
  );
}

/** Chọn màu ngoại thất bằng ô màu; tên và phụ phí của màu đang chọn ghi cạnh nhãn */
export function ColorField({
  model,
  value,
  onChange,
  className,
}: {
  model: CatalogVehicle;
  value: VehicleSel;
  onChange: (sel: VehicleSel) => void;
  className?: string;
}) {
  const t = useTranslations("Tools");
  const locale = useLocale() as "vi" | "en";
  const exterior = model.colors.filter((c) => c.type === "exterior");
  if (!exterior.length) return null;
  const current = exterior.find((c) => c.slug === value.exterior);
  // Ưu tiên ô màu của model 3D: có gradient cho màu hai tông
  const paints = vehicles3D[model.slug]?.colors;

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <p aria-live="polite" className="text-sm font-medium text-ink">
        {t("color")}
        {current && (
          <span className="font-normal text-body">
            {": "}
            {current.name}
            {current.surcharge ? ` (+${formatVnd(current.surcharge, locale)})` : ""}
          </span>
        )}
      </p>
      <SwatchGroup
        shape="round"
        label={t("color")}
        value={value.exterior}
        onValueChange={(exterior) => onChange({ ...value, exterior })}
        options={exterior.map((c) => ({
          value: c.slug,
          name: c.surcharge ? `${c.name} (+${formatVnd(c.surcharge, locale)})` : c.name,
          color: paints?.find((p) => p.id === c.slug)?.swatch ?? c.hex,
        }))}
      />
    </div>
  );
}
