"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { useAuthErrors } from "@/components/auth/auth-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { api, type ApiErrorBody, type ApiResult } from "@/lib/api/client";
import { cn } from "@/lib/utils";

export type Page<T> = { items: T[]; total: number; page: number; pageSize: number };

/** GET một trang dữ liệu admin; đổi tham số thì tải lại. */
export function useAdminQuery<T>(path: string, query: Record<string, string | number | undefined>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<ApiErrorBody>();
  const key = JSON.stringify(query);

  const load = useCallback(async () => {
    const res = await api<T>(path, { query: JSON.parse(key) });
    if (res.ok) {
      setData(res.data);
      setError(undefined);
    } else setError(res.error);
  }, [path, key]);

  useEffect(() => {
    // Đồng bộ với API khi tham số đổi; setState chạy sau khi fetch xong
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return { data, error, reload: load };
}

/** Báo lỗi API bằng toast, trả về lỗi theo trường đã dịch để form hiện dưới ô nhập. */
export function useApiFeedback() {
  const t = useTranslations("Admin");
  const { message, fieldErrors } = useAuthErrors();
  return useCallback(
    <T,>(res: ApiResult<T>, success?: string): Record<string, string> | null => {
      if (res.ok) {
        if (success) toast.success(success);
        return null;
      }
      const fields = fieldErrors(res.error);
      const known = t.has(`errors.${res.error.code}` as Parameters<typeof t>[0]);
      toast.error(
        known ? t(`errors.${res.error.code}` as Parameters<typeof t>[0]) : message(res.error.code),
      );
      return fields;
    },
    [t, message, fieldErrors],
  );
}

/**
 * Sau khi sửa danh mục: báo Next.js làm mới cache danh mục, trang công khai hiện dữ liệu mới ở lần xem kế tiếp.
 */
export async function revalidateCatalog(): Promise<boolean> {
  const res = await fetch("/api/revalidate", { method: "POST", credentials: "same-origin" }).catch(
    () => null,
  );
  return !!res?.ok;
}

export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-end gap-3">{children}</div>;
}

export function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTranslations("Admin");
  const [draft, setDraft] = useState(value);
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onChange(draft.trim());
      }}
    >
      <Input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={t("search")}
        aria-label={t("search")}
        className="h-10 w-56"
      />
      <Button type="submit" variant="secondary" size="sm" aria-label={t("search")}>
        <Search className="size-4" aria-hidden />
      </Button>
    </form>
  );
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const t = useTranslations("Admin");
  return (
    <NativeSelect
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-48"
    >
      <option value="">
        {label}: {t("all")}
      </option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </NativeSelect>
  );
}

export function ExportLink({ table }: { table: string }) {
  const t = useTranslations("Admin");
  return (
    <a
      href={`/api/v1/admin/export/${table}.csv`}
      className={buttonVariants({ variant: "outline", size: "sm", className: "ml-auto" })}
    >
      <Download className="size-4" aria-hidden />
      {t("exportCsv")}
    </a>
  );
}

export function Pager({ page, onPage }: { page?: Page<unknown>; onPage: (p: number) => void }) {
  const t = useTranslations("Admin");
  if (!page) return null;
  const pages = Math.max(1, Math.ceil(page.total / page.pageSize));
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted">
      <span>{t("total", { count: page.total })}</span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page.page <= 1}
          onClick={() => onPage(page.page - 1)}
          aria-label={t("prev")}
        >
          <ChevronLeft className="size-4" aria-hidden />
        </Button>
        <span>
          {page.page} / {pages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page.page >= pages}
          onClick={() => onPage(page.page + 1)}
          aria-label={t("next")}
        >
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

/** Bảng gọn cho trang quản trị: cuộn ngang trên màn hình hẹp. */
export function Table({ head, children }: { head: React.ReactNode[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-sm border border-line">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-surface text-xs text-muted uppercase">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="px-3 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({ className, ...props }: React.ComponentProps<"td">) {
  return <td className={cn("px-3 py-2.5 align-top text-body", className)} {...props} />;
}

export function Empty({ loading, colSpan }: { loading: boolean; colSpan: number }) {
  const t = useTranslations("Admin");
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-8 text-center text-muted">
        {loading ? t("loading") : t("empty")}
      </td>
    </tr>
  );
}

/** Ô chọn trạng thái ngay trong bảng: đổi là lưu. */
export function StatusSelect({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => Promise<void>;
  label: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <NativeSelect
      aria-label={label}
      value={value}
      disabled={busy}
      onChange={async (e) => {
        setBusy(true);
        await onChange(e.target.value);
        setBusy(false);
      }}
      className="h-9 w-40 text-sm"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </NativeSelect>
  );
}
