"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import type { CatalogVehicle, Province } from "@/lib/catalog/types";
import { onRoadCost, standardCarTaxRate, type FeeConfig } from "@/lib/estimate";
import { formatNumber, formatVnd } from "@/lib/format";
import type messages from "../../../messages/vi.json";
import { ColorField, defaultSel, selPrice, VehicleFields, type VehicleSel } from "./vehicle-fields";
import { VehicleStage } from "./vehicle-stage";

type Msg = (typeof messages)["Tools"]["onRoad"];
type Tier = keyof Msg["vinclubTier"];
type Program = keyof Msg["program"];
type FeeKey = Exclude<keyof Msg["fee"], "registrationTaxRate">;

type Kind = "car" | "scooter";

/** "2027-02-28" -> "28/02/2027" (không qua Date để khỏi lệch múi giờ) */
export const dmy = (iso: string) => iso.split("-").reverse().join("/");

/** Dự toán chi phí lăn bánh (F-25): tab Ô tô / Xe máy, mỗi tab giữ lựa chọn riêng */
export function OnRoadEstimator({
  cars,
  scooters,
  provinces,
  fees,
}: {
  cars: CatalogVehicle[];
  scooters: CatalogVehicle[];
  provinces: Province[];
  fees: FeeConfig;
}) {
  const t = useTranslations("Tools");
  const [kind, setKind] = useState<Kind>("car");
  return (
    <Tabs variant="pill" value={kind} onValueChange={(v) => setKind(v as Kind)}>
      <TabsList aria-label={t("onRoad.vehicleType")}>
        <TabsTrigger value="car">{t("cars")}</TabsTrigger>
        <TabsTrigger value="scooter">{t("scooters")}</TabsTrigger>
      </TabsList>
      <TabsContent value="car" forceMount hidden={kind !== "car"}>
        <Estimator kind="car" models={cars} provinces={provinces} fees={fees} />
      </TabsContent>
      <TabsContent value="scooter" forceMount hidden={kind !== "scooter"}>
        <Estimator kind="scooter" models={scooters} provinces={provinces} fees={fees} />
      </TabsContent>
    </Tabs>
  );
}

function Estimator({
  kind,
  models,
  provinces,
  fees,
}: {
  kind: Kind;
  models: CatalogVehicle[];
  provinces: Province[];
  fees: FeeConfig;
}) {
  const t = useTranslations("Tools");
  const locale = useLocale() as "vi" | "en";
  const vnd = (n: number) => formatVnd(n, locale);
  const id = useId();
  const [sel, setSel] = useState<VehicleSel>(() => defaultSel(models[0]));
  const [province, setProvince] = useState(provinces[0]?.code ?? "");
  const [vinclub, setVinclub] = useState("none");
  const [programs, setPrograms] = useState<string[]>([]);

  const model = models.find((m) => m.slug === sel.model) ?? models[0];
  const price = selPrice(models, sel);
  const result = onRoadCost(
    {
      type: kind,
      segment: model.segment,
      seats: model.seats,
      price,
      province,
      vinclub,
      programs,
    },
    fees,
  );
  const available = fees.promotions.programs.filter((p) => p.types.includes(kind));
  const variant = model.variants.find((v) => v.slug === sel.variant);
  const query = new URLSearchParams({
    model: sel.model,
    variant: sel.variant,
    exterior: sel.exterior,
  });
  if (model.batteryOptions.length) query.set("battery", sel.battery);
  const depositHref = `/dat-coc/${kind === "car" ? "o-to" : "xe-may-dien"}?${query}`;
  const loanHref = `/du-toan/tra-gop?${new URLSearchParams({ model: sel.model, variant: sel.variant })}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="space-y-6">
        <VehicleStage key={model.slug} model={model} colorId={sel.exterior} />
        <ColorField model={model} value={sel} onChange={setSel} />
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">{t("onRoad.vehicle")}</h2>
          <VehicleFields models={models} value={sel} onChange={setSel} showColor={false} />
        </section>
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">{t("onRoad.promotions")}</h2>
          {kind === "car" && (
            <Field label={t("onRoad.vinclub")} htmlFor={`${id}-vinclub`} className="sm:max-w-sm">
              <NativeSelect
                id={`${id}-vinclub`}
                value={vinclub}
                onChange={(e) => setVinclub(e.target.value)}
              >
                {fees.promotions.vinclub.map((v) => (
                  <option key={v.code} value={v.code}>
                    {t(`onRoad.vinclubTier.${v.code as Tier}`)}
                    {v.percent ? ` (-${formatNumber(v.percent, locale, 1)}%)` : ""}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
          {available.map((p) => (
            <CheckboxField
              key={p.code}
              id={`${id}-${p.code}`}
              checked={programs.includes(p.code)}
              onCheckedChange={(on) =>
                setPrograms((cur) => (on ? [...cur, p.code] : cur.filter((c) => c !== p.code)))
              }
              label={
                <>
                  {t(`onRoad.program.${p.code as Program}`)}{" "}
                  <span className="text-muted">
                    (
                    {p.percent
                      ? `-${formatNumber(p.percent, locale, 1)}%`
                      : `-${vnd(p.amount ?? 0)}`}
                    )
                  </span>
                </>
              }
            />
          ))}
          <p className="text-xs text-muted">{t("onRoad.promotionsNote")}</p>
        </section>
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-ink">{t("onRoad.registration")}</h2>
          <Field label={t("onRoad.province")} htmlFor={`${id}-province`} className="sm:max-w-sm">
            <NativeSelect
              id={`${id}-province`}
              value={province}
              onChange={(e) => setProvince(e.target.value)}
            >
              {provinces.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </section>
      </div>

      <aside
        aria-labelledby={`${id}-result`}
        className="h-fit rounded-sm border border-line bg-white p-5 lg:sticky lg:top-24"
      >
        <h2 id={`${id}-result`} className="text-lg font-semibold text-ink">
          {t("onRoad.result")}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {model.name}
          {variant && model.variants.length > 1 ? ` ${variant.name}` : ""} ·{" "}
          {provinces.find((p) => p.code === province)?.name}
        </p>
        <dl className="mt-4 divide-y divide-line text-sm">
          <Line label={t("onRoad.price")} value={vnd(result.price)} />
          {result.discounts.map((d) => (
            <Line
              key={d.key}
              label={
                d.kind === "vinclub"
                  ? t("onRoad.discount.vinclub", {
                      name: t(`onRoad.vinclubTier.${d.code as Tier}`),
                    })
                  : t("onRoad.discount.program", {
                      name: t(`onRoad.program.${d.code as Program}`),
                    })
              }
              value={vnd(d.amount)}
              className="text-success"
            />
          ))}
          {result.fees.map((l) => (
            <Line
              key={l.key}
              label={
                l.key === "registrationTax"
                  ? t("onRoad.fee.registrationTaxRate", {
                      rate: formatNumber(l.rate ?? 0, locale, 1),
                    })
                  : t(`onRoad.fee.${l.key as FeeKey}`)
              }
              value={vnd(l.amount)}
            />
          ))}
        </dl>
        <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-ink pt-3">
          <span className="font-semibold text-ink">{t("onRoad.total")}</span>
          <span className="text-xl font-semibold text-brand">{vnd(result.total)}</span>
        </div>
        <p className="mt-3 text-xs text-muted">
          {kind === "car"
            ? t("onRoad.evTaxNote", {
                until: dmy(fees.car.registrationTax.evUntil),
                rate: standardCarTaxRate(province, fees),
              })
            : t("onRoad.scooterNote")}{" "}
          {t("onRoad.disclaimer", { date: dmy(fees.asOf) })}
        </p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <Button asChild size="sm">
            <Link href={depositHref}>{t("deposit")}</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href={loanHref}>{t("onRoad.toLoan")}</Link>
          </Button>
        </div>
      </aside>
    </div>
  );
}

function Line({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-body">{label}</dt>
      <dd className={className ?? "text-ink"}>{value}</dd>
    </div>
  );
}
