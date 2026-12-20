"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Paperclip } from "lucide-react";
import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatVnd } from "@/lib/format";
import {
  Cell,
  Empty,
  ExportLink,
  FilterSelect,
  Pager,
  SearchBox,
  StatusSelect,
  Table,
  Toolbar,
  useAdminQuery,
  useApiFeedback,
  type Page,
} from "./shared";

type S = components["schemas"];
const ORDER_STATUSES = ["pending", "paid", "failed", "cancelled"] as const;
const BOOKING_STATUSES = ["new", "confirmed", "done", "cancelled"] as const;
const TICKET_STATUSES = ["new", "in_progress", "closed"] as const;

function useFilters() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  return {
    page,
    status,
    q,
    setPage,
    setStatus: (v: string) => {
      setStatus(v);
      setPage(1);
    },
    setQ: (v: string) => {
      setQ(v);
      setPage(1);
    },
  };
}

export function StatsPanel() {
  const t = useTranslations("Admin");
  const th = useTranslations("Account.history");
  const ts = useTranslations("Account.support");
  const { data } = useAdminQuery<S["StatsOut"]>("/admin/stats", {});
  const sum = (o?: Record<string, number>) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
  const cards = [
    {
      label: t("tabs.orders"),
      total: sum(data?.orders),
      detail: ORDER_STATUSES.map((s) => `${th(`orderStatus.${s}`)}: ${data?.orders[s] ?? 0}`),
    },
    {
      label: t("tabs.bookings"),
      total: sum(data?.bookings),
      detail: BOOKING_STATUSES.map((s) => `${th(`bookingStatus.${s}`)}: ${data?.bookings[s] ?? 0}`),
    },
    {
      label: t("tabs.tickets"),
      total: sum(data?.tickets),
      detail: TICKET_STATUSES.map((s) => `${ts(`status.${s}`)}: ${data?.tickets[s] ?? 0}`),
    },
    { label: t("tabs.leads"), total: data?.leads ?? 0, detail: [] },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-sm border border-line p-5">
          <p className="text-sm text-muted">{c.label}</p>
          <p className="mt-1 text-3xl font-semibold text-ink">{data ? c.total : "…"}</p>
          <ul className="mt-3 space-y-0.5 text-xs text-muted">
            {c.detail.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function OrdersPanel() {
  const t = useTranslations("Admin");
  const th = useTranslations("Account.history");
  const format = useFormatter();
  const feedback = useApiFeedback();
  const f = useFilters();
  const { data, reload } = useAdminQuery<Page<S["OrderOut"]>>("/admin/orders", {
    page: f.page,
    status: f.status,
    q: f.q,
  });
  const options = ORDER_STATUSES.map((s) => ({ value: s, label: th(`orderStatus.${s}`) }));

  return (
    <>
      <Toolbar>
        <SearchBox value={f.q} onChange={f.setQ} />
        <FilterSelect
          label={t("status")}
          value={f.status}
          onChange={f.setStatus}
          options={options}
        />
        <ExportLink table="orders" />
      </Toolbar>
      <Table
        head={[
          t("cols.code"),
          t("cols.customer"),
          t("cols.vehicle"),
          t("cols.total"),
          t("cols.created"),
          t("status"),
        ]}
      >
        {!data?.items.length ? (
          <Empty loading={!data} colSpan={6} />
        ) : (
          data.items.map((o) => (
            <tr key={o.id}>
              <Cell className="font-medium text-ink">{o.code}</Cell>
              <Cell>
                {o.fullName}
                <br />
                <span className="text-xs text-muted">
                  {o.phone} · {o.email}
                </span>
              </Cell>
              <Cell>
                {o.model.name} · {o.variant.name}
                <br />
                <span className="text-xs text-muted">
                  {o.extColor.name} · {o.showroom.name}
                </span>
              </Cell>
              <Cell>
                {formatVnd(o.totalPrice)}
                <br />
                <span className="text-xs text-muted">
                  {t("cols.deposit")}: {formatVnd(o.depositAmount)}
                  {o.voucherCode && ` · ${o.voucherCode}`}
                </span>
              </Cell>
              <Cell>{format.dateTime(new Date(o.createdAt), "short")}</Cell>
              <Cell>
                <StatusSelect
                  label={t("status")}
                  value={o.status}
                  options={options}
                  onChange={async (status) => {
                    const res = await api(`/admin/orders/${o.code}`, {
                      method: "PATCH",
                      json: { status },
                    });
                    feedback(res, t("saved"));
                    await reload();
                  }}
                />
              </Cell>
            </tr>
          ))
        )}
      </Table>
      <Pager page={data} onPage={f.setPage} />
    </>
  );
}

export function BookingsPanel() {
  const t = useTranslations("Admin");
  const th = useTranslations("Account.history");
  const format = useFormatter();
  const feedback = useApiFeedback();
  const f = useFilters();
  const [kind, setKind] = useState("");
  const { data, reload } = useAdminQuery<Page<S["BookingOut"]>>("/admin/bookings", {
    page: f.page,
    status: f.status,
    q: f.q,
    kind,
  });
  const options = BOOKING_STATUSES.map((s) => ({ value: s, label: th(`bookingStatus.${s}`) }));

  return (
    <>
      <Toolbar>
        <SearchBox value={f.q} onChange={f.setQ} />
        <FilterSelect
          label={t("status")}
          value={f.status}
          onChange={f.setStatus}
          options={options}
        />
        <FilterSelect
          label={t("kind")}
          value={kind}
          onChange={(v) => {
            setKind(v);
            f.setPage(1);
          }}
          options={[
            { value: "test_drive", label: th("tabs.testDrives") },
            { value: "service", label: th("tabs.services") },
          ]}
        />
        <ExportLink table="bookings" />
      </Toolbar>
      <Table
        head={[
          t("kind"),
          t("cols.customer"),
          t("cols.vehicle"),
          t("cols.schedule"),
          t("cols.place"),
          t("status"),
        ]}
      >
        {!data?.items.length ? (
          <Empty loading={!data} colSpan={6} />
        ) : (
          data.items.map((b) => (
            <tr key={b.id}>
              <Cell>{b.kind === "service" ? th("tabs.services") : th("tabs.testDrives")}</Cell>
              <Cell>
                {b.fullName}
                <br />
                <span className="text-xs text-muted">
                  {b.phone}
                  {b.email && ` · ${b.email}`}
                </span>
              </Cell>
              <Cell>
                {b.model.name}
                {b.licensePlate && (
                  <span className="block text-xs text-muted">{b.licensePlate}</span>
                )}
              </Cell>
              <Cell>
                {format.dateTime(new Date(`${b.date}T00:00:00`), "short")}
                <br />
                <span className="text-xs text-muted">{b.timeslot}</span>
              </Cell>
              <Cell>{b.location?.name ?? b.address ?? b.provinceCode}</Cell>
              <Cell>
                <StatusSelect
                  label={t("status")}
                  value={b.status}
                  options={options}
                  onChange={async (status) => {
                    const res = await api(`/admin/bookings/${b.id}`, {
                      method: "PATCH",
                      json: { status },
                    });
                    feedback(res, t("saved"));
                    await reload();
                  }}
                />
              </Cell>
            </tr>
          ))
        )}
      </Table>
      <Pager page={data} onPage={f.setPage} />
    </>
  );
}

export function TicketsPanel() {
  const t = useTranslations("Admin");
  const ts = useTranslations("Account.support");
  const format = useFormatter();
  const feedback = useApiFeedback();
  const f = useFilters();
  const { data, reload } = useAdminQuery<Page<S["TicketOut"]>>("/admin/tickets", {
    page: f.page,
    status: f.status,
    q: f.q,
  });
  const options = TICKET_STATUSES.map((s) => ({ value: s, label: ts(`status.${s}`) }));

  return (
    <>
      <Toolbar>
        <SearchBox value={f.q} onChange={f.setQ} />
        <FilterSelect
          label={t("status")}
          value={f.status}
          onChange={f.setStatus}
          options={options}
        />
        <ExportLink table="tickets" />
      </Toolbar>
      <Table
        head={[
          t("cols.title"),
          t("cols.customer"),
          t("cols.detail"),
          t("cols.created"),
          t("status"),
        ]}
      >
        {!data?.items.length ? (
          <Empty loading={!data} colSpan={5} />
        ) : (
          data.items.map((x) => (
            <tr key={x.id}>
              <Cell className="font-medium text-ink">
                {x.title}
                <span className="block text-xs font-normal text-muted">
                  {ts(`subjects.${x.subject as "other"}`)} · {x.vehicle}
                </span>
              </Cell>
              <Cell>
                {x.fullName}
                <br />
                <span className="text-xs text-muted">
                  {x.phone} · {x.email} · {ts(`channels.${x.contactChannel as "both"}`)}
                </span>
              </Cell>
              <Cell className="max-w-sm">
                <p className="line-clamp-3 whitespace-pre-line">{x.detail}</p>
                {x.location && <p className="text-xs text-muted">{x.location.name}</p>}
                {x.hasAttachment && (
                  <a
                    href={`/api/v1/support-tickets/${x.id}/attachment`}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                  >
                    <Paperclip className="size-3.5" aria-hidden />
                    {ts("attachment")}
                  </a>
                )}
              </Cell>
              <Cell>{format.dateTime(new Date(x.createdAt), "short")}</Cell>
              <Cell>
                <StatusSelect
                  label={t("status")}
                  value={x.status}
                  options={options}
                  onChange={async (status) => {
                    const res = await api(`/admin/tickets/${x.id}`, {
                      method: "PATCH",
                      json: { status },
                    });
                    feedback(res, t("saved"));
                    await reload();
                  }}
                />
              </Cell>
            </tr>
          ))
        )}
      </Table>
      <Pager page={data} onPage={f.setPage} />
    </>
  );
}

export function LeadsPanel() {
  const t = useTranslations("Admin");
  const format = useFormatter();
  const f = useFilters();
  const [kind, setKind] = useState("");
  const { data } = useAdminQuery<Page<S["LeadOut"]>>("/admin/leads", {
    page: f.page,
    q: f.q,
    kind,
  });

  return (
    <>
      <Toolbar>
        <SearchBox value={f.q} onChange={f.setQ} />
        <FilterSelect
          label={t("kind")}
          value={kind}
          onChange={(v) => {
            setKind(v);
            f.setPage(1);
          }}
          options={[
            { value: "lead", label: t("leadKinds.lead") },
            { value: "contact", label: t("leadKinds.contact") },
          ]}
        />
        <ExportLink table="leads" />
      </Toolbar>
      <Table
        head={[
          t("kind"),
          t("cols.customer"),
          t("cols.detail"),
          t("cols.source"),
          t("cols.created"),
        ]}
      >
        {!data?.items.length ? (
          <Empty loading={!data} colSpan={5} />
        ) : (
          data.items.map((l) => {
            const payload = l.payload as Record<string, string | undefined>;
            return (
              <tr key={l.id}>
                <Cell>{t(`leadKinds.${payload.kind === "contact" ? "contact" : "lead"}`)}</Cell>
                <Cell>
                  {l.fullName || "—"}
                  <br />
                  <span className="text-xs text-muted">
                    {[l.phone, l.email].filter(Boolean).join(" · ")}
                  </span>
                </Cell>
                <Cell className="max-w-sm">
                  {l.modelSlug && <span className="block font-medium">{l.modelSlug}</span>}
                  <span className="line-clamp-3">
                    {payload.message ?? payload.note ?? payload.provinceCode ?? ""}
                  </span>
                </Cell>
                <Cell className="text-xs">{l.source}</Cell>
                <Cell>{format.dateTime(new Date(l.createdAt), "short")}</Cell>
              </tr>
            );
          })
        )}
      </Table>
      <Pager page={data} onPage={f.setPage} />
    </>
  );
}
