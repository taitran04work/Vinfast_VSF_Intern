import { AnimatePresence, motion } from 'framer-motion'
import { ChevronUp, Info, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { AnimatedNumber } from '@/components/common/animated-number'
import { Button } from '@/components/ui/button'
import { BATTERY_LABEL } from '@/lib/labels'
import { formatVnd } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Quote } from '@/types/api'

interface Props {
  quote: Quote
  serverQuote: Quote | undefined
  verifying: boolean
  serverError: boolean
  onDeposit: () => void
}

function Lines({ quote }: { quote: Quote }) {
  const rows = [
    { label: `Phiên bản ${quote.versionName}`, value: quote.basePrice },
    { label: `Màu ${quote.colorName}`, value: quote.colorSurcharge },
    { label: BATTERY_LABEL[quote.batteryOption], value: quote.batteryPrice },
  ]
  return (
    <dl className="space-y-3 text-[15px]">
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between gap-4">
          <dt className="text-neutral-600 dark:text-neutral-400">{r.label}</dt>
          <dd className="font-medium tabular-nums">{r.value ? formatVnd(r.value) : 'Miễn phí'}</dd>
        </div>
      ))}
      {quote.monthlyBatteryFee > 0 && (
        <div className="flex justify-between gap-4">
          <dt className="text-neutral-600 dark:text-neutral-400">Phí thuê pin</dt>
          <dd className="font-medium tabular-nums">{formatVnd(quote.monthlyBatteryFee)}/tháng</dd>
        </div>
      )}
    </dl>
  )
}

function VerifyBadge({ quote, serverQuote, verifying, serverError }: Omit<Props, 'onDeposit'>) {
  if (serverError)
    return (
      <p className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
        <Info className="size-4" aria-hidden /> Chưa đối chiếu được với máy chủ: giá đang là ước tính.
      </p>
    )
  if (verifying || !serverQuote)
    return <p className="text-xs text-neutral-500">Đang đối chiếu giá với hệ thống…</p>
  if (serverQuote.total !== quote.total)
    return (
      <p className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
        <Info className="size-4" aria-hidden /> Giá hệ thống: {formatVnd(serverQuote.total)}. Giá này được áp
        dụng khi đặt cọc.
      </p>
    )
  return (
    <p className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
      <ShieldCheck className="size-4" aria-hidden /> Giá đã được hệ thống xác nhận
    </p>
  )
}

/** Desktop: thẻ dính đáy cột phải, luôn thấy tổng giá khi đang chọn tuỳ chọn */
export function SummaryPanel(props: Props) {
  const { quote, onDeposit } = props
  return (
    <aside
      aria-label="Tổng kết cấu hình"
      className="shadow-lift dark:bg-ink-card/90 sticky bottom-6 rounded-3xl border border-black/5 bg-white/90 p-7 backdrop-blur-xl dark:border-white/10"
    >
      <p className="text-brand text-sm font-semibold tracking-[0.16em] uppercase">Tổng kết</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight">{quote.carName}</h2>
      <div className="mt-6 border-y border-neutral-200 py-6 dark:border-white/10">
        <Lines quote={quote} />
      </div>
      <div className="mt-6 flex items-end justify-between gap-4">
        <span className="text-neutral-600 dark:text-neutral-400">Tổng giá xe</span>
        <span className="text-3xl font-semibold tracking-tight">
          <AnimatedNumber value={quote.total} format={formatVnd} />
        </span>
      </div>
      <p className="mt-1 text-right text-xs text-neutral-500">Đã gồm VAT · Lệ phí trước bạ 0%</p>
      <div className="mt-4">
        <VerifyBadge {...props} />
      </div>
      <Button size="lg" className="mt-7 w-full" onClick={onDeposit}>
        Đặt cọc {formatVnd(quote.depositAmount)}
      </Button>
      <p className="mt-3 text-center text-xs text-neutral-500">Hoàn cọc 100% nếu bạn thay đổi ý định</p>
    </aside>
  )
}

/** Mobile: thanh dính đáy, chạm để mở chi tiết */
export function SummaryBar(props: Props) {
  const { quote, onDeposit } = props
  const [open, setOpen] = useState(false)
  return (
    <div className="dark:bg-ink/90 fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/90 backdrop-blur-xl lg:hidden dark:border-white/10">
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="summary-details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="container-page space-y-4 pt-5">
              <Lines quote={quote} />
              <VerifyBadge {...props} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="container-page flex items-center justify-between gap-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="summary-details"
          className="text-left"
        >
          <span className="flex items-center gap-1 text-xs text-neutral-500">
            Tổng giá <ChevronUp className={cn('size-3.5 transition-transform', !open && 'rotate-180')} />
          </span>
          <span className="text-lg font-semibold">
            <AnimatedNumber value={quote.total} format={formatVnd} />
          </span>
        </button>
        <Button onClick={onDeposit}>Đặt cọc</Button>
      </div>
    </div>
  )
}
