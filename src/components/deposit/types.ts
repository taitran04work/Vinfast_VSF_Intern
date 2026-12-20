import type { components } from "@/lib/api/schema";

export type OrderOut = components["schemas"]["OrderOut"];
export type PriceOut = components["schemas"]["PriceOut"];
export type VoucherValidateOut = components["schemas"]["VoucherValidateOut"];

/** Ô tô và xe buýt đặt cọc ở /dat-coc/o-to; xe máy ở /dat-coc/xe-may-dien. */
export type DepositKind = "cars" | "scooters";
