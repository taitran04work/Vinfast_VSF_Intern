import { ChevronLeft, ChevronRight, KeyRound, LogOut } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '@/api/http'
import { useRegistrations } from '@/api/queries'
import { Seo } from '@/components/common/seo'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { BATTERY_LABEL, REGISTRATION_LABEL } from '@/lib/labels'
import { formatDate, formatDateTime, formatVnd } from '@/lib/format'
import { cn } from '@/lib/utils'

const KEY = 'vf-admin-key'

/** Trang quản trị đơn giản: xem danh sách đăng ký (bảo vệ bằng header X-Api-Key) */
export default function AdminPage() {
  const [apiKey, setApiKey] = useState<string | null>(() => sessionStorage.getItem(KEY))
  const [draft, setDraft] = useState('')
  const [page, setPage] = useState(1)
  const { data, isPending, isFetching, error } = useRegistrations(apiKey, page)

  const unauthorized = error instanceof ApiError && error.status === 401

  const login = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.trim()) return
    sessionStorage.setItem(KEY, draft.trim())
    setApiKey(draft.trim())
    setPage(1)
  }
  const logout = () => {
    sessionStorage.removeItem(KEY)
    setApiKey(null)
    setDraft('')
  }

  if (!apiKey || unauthorized) {
    return (
      <section className="container-page grid min-h-[80vh] place-items-center pt-24 pb-16">
        <Seo title="Quản trị" description="Khu vực quản trị" noindex />
        <form
          onSubmit={login}
          className="w-full max-w-md rounded-3xl border border-neutral-200 p-8 dark:border-white/10"
        >
          <span className="bg-brand/10 text-brand grid size-12 place-items-center rounded-2xl">
            <KeyRound className="size-6" aria-hidden />
          </span>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">Quản trị đăng ký</h1>
          <p className="mt-2 text-neutral-500">Nhập API key quản trị để xem danh sách.</p>
          <Field
            id="api-key"
            label="API key"
            className="mt-8"
            error={unauthorized ? 'API key không đúng.' : undefined}
          >
            <Input
              id="api-key"
              type="password"
              autoComplete="off"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-invalid={unauthorized}
            />
          </Field>
          <Button type="submit" className="mt-6 w-full" size="lg">
            Đăng nhập
          </Button>
        </form>
      </section>
    )
  }

  return (
    <section className="container-page pt-28 pb-20">
      <Seo title="Quản trị" description="Khu vực quản trị" noindex />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-display text-4xl">Danh sách đăng ký</h1>
          <p className="mt-2 text-neutral-500">{data ? `${data.totalCount} đăng ký` : 'Đang tải…'}</p>
        </div>
        <Button variant="outline" size="sm" onClick={logout}>
          <LogOut /> Thoát
        </Button>
      </div>

      {error && !unauthorized && <p className="mt-8 text-red-600">{error.message}</p>}

      <div
        className="mt-8 overflow-x-auto rounded-3xl border border-neutral-200 dark:border-white/10"
        data-lenis-prevent
      >
        <table className={cn('w-full min-w-[960px] text-left text-sm', isFetching && 'opacity-60')}>
          <thead className="bg-mist dark:bg-ink-card text-xs tracking-wide text-neutral-500 uppercase">
            <tr>
              {[
                'Mã',
                'Loại',
                'Khách hàng',
                'Liên hệ',
                'Tỉnh/thành',
                'Xe & cấu hình',
                'Tổng giá',
                'Ngày hẹn',
                'Tạo lúc',
              ].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-white/10">
            {isPending
              ? Array.from({ length: 5 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={9} className="px-4 py-3">
                      <Skeleton className="h-6" />
                    </td>
                  </tr>
                ))
              : data?.items.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{r.code}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-1 text-xs font-medium',
                          r.type === 'Deposit'
                            ? 'bg-brand/10 text-brand'
                            : 'bg-emerald-500/10 text-emerald-600',
                        )}
                      >
                        {REGISTRATION_LABEL[r.type]}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">{r.fullName}</td>
                    <td className="px-4 py-3">
                      {r.phone}
                      <br />
                      <span className="text-neutral-500">{r.email}</span>
                    </td>
                    <td className="px-4 py-3">{r.province}</td>
                    <td className="px-4 py-3">
                      {r.carName}
                      {r.versionName && (
                        <span className="block text-neutral-500">
                          {r.versionName} · {r.colorName} ·{' '}
                          {r.batteryOption ? BATTERY_LABEL[r.batteryOption] : ''}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{r.total ? formatVnd(r.total) : '—'}</td>
                    <td className="px-4 py-3">{formatDate(r.preferredDate)}</td>
                    <td className="px-4 py-3 text-neutral-500">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))}
            {data && data.items.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-neutral-500">
                  Chưa có đăng ký nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data && data.totalPages > 1 && (
        <nav aria-label="Phân trang" className="mt-6 flex items-center justify-end gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage((p) => p - 1)}
            disabled={page <= 1}
            aria-label="Trang trước"
          >
            <ChevronLeft />
          </Button>
          <span className="text-sm tabular-nums">
            Trang {data.page}/{data.totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= data.totalPages}
            aria-label="Trang sau"
          >
            <ChevronRight />
          </Button>
        </nav>
      )}
    </section>
  )
}
