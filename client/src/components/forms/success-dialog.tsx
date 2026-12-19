import { motion } from 'framer-motion'
import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { BATTERY_LABEL, REGISTRATION_LABEL } from '@/lib/labels'
import { formatDate, formatVnd } from '@/lib/format'
import type { RegistrationResult } from '@/types/api'

interface Props {
  result: RegistrationResult | null
  onClose: () => void
}

export function SuccessDialog({ result, onClose }: Props) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* trình duyệt chặn clipboard: bỏ qua */
    }
  }

  return (
    <Dialog open={!!result} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md text-center">
        {result && (
          <>
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
              className="mx-auto mb-6 grid size-16 place-items-center rounded-full bg-emerald-500 text-white"
            >
              <Check className="size-8" strokeWidth={3} aria-hidden />
            </motion.div>
            <DialogHeader>
              <DialogTitle>Cảm ơn bạn!</DialogTitle>
              <DialogDescription>
                Yêu cầu {REGISTRATION_LABEL[result.type].toLowerCase()} {result.carName} vào ngày{' '}
                {formatDate(result.preferredDate)} đã được ghi nhận. Tư vấn viên sẽ liên hệ trong vòng 24 giờ.
              </DialogDescription>
            </DialogHeader>

            <div className="bg-mist mt-2 rounded-2xl p-5 dark:bg-white/5">
              <p className="text-xs tracking-[0.16em] text-neutral-500 uppercase">Mã đăng ký</p>
              <div className="mt-2 flex items-center justify-center gap-2">
                <p className="font-mono text-2xl font-semibold tracking-wider">{result.code}</p>
                <button
                  type="button"
                  onClick={copy}
                  aria-label="Sao chép mã đăng ký"
                  className="grid size-9 place-items-center rounded-full text-neutral-500 hover:bg-black/5 dark:hover:bg-white/10"
                >
                  {copied ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
                </button>
              </div>
              <p className="sr-only" aria-live="polite">
                {copied ? 'Đã sao chép mã' : ''}
              </p>
            </div>

            {result.quote && (
              <dl className="mt-5 space-y-2 text-left text-[15px]">
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Cấu hình</dt>
                  <dd className="text-right font-medium">
                    {result.quote.versionName} · {result.quote.colorName} ·{' '}
                    {BATTERY_LABEL[result.quote.batteryOption]}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Tổng giá xe (hệ thống tính)</dt>
                  <dd className="font-semibold tabular-nums">{formatVnd(result.quote.total)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Tiền đặt cọc</dt>
                  <dd className="font-semibold tabular-nums">{formatVnd(result.quote.depositAmount)}</dd>
                </div>
              </dl>
            )}

            <div className="mt-8 grid gap-3">
              <Button size="lg" onClick={onClose}>
                Hoàn tất
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link to="/">Về trang chủ</Link>
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
