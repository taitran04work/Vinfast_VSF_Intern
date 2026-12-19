import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCar } from '@/api/queries'
import { Seo } from '@/components/common/seo'
import { RegistrationForm, type RegistrationDefaults } from '@/components/forms/registration-form'
import { SuccessDialog } from '@/components/forms/success-dialog'
import { easeOutExpo, fadeUp, stagger } from '@/lib/motion'
import type { RegistrationResult, RegistrationType } from '@/types/api'

const STEPS: Record<RegistrationType, string[]> = {
  TestDrive: [
    'Gửi đăng ký trong 1 phút',
    'Tư vấn viên gọi xác nhận lịch trong 24 giờ',
    'Trải nghiệm xe tại showroom gần bạn',
  ],
  Deposit: [
    'Chọn cấu hình, hệ thống tự tính giá chính xác',
    'Tư vấn viên liên hệ hướng dẫn thanh toán tiền cọc',
    'Nhận xe tại showroom theo lịch bàn giao',
  ],
}

export default function RegisterPage() {
  const [params] = useSearchParams()
  const initialType: RegistrationType = params.get('loai') === 'dat-coc' ? 'Deposit' : 'TestDrive'
  const [type, setType] = useState<RegistrationType>(initialType)
  const [slug, setSlug] = useState(params.get('xe') ?? '')
  const [result, setResult] = useState<RegistrationResult | null>(null)
  const { data: car } = useCar(slug || undefined)

  const defaults: RegistrationDefaults = {
    type: initialType,
    carSlug: params.get('xe') ?? undefined,
    versionId: params.get('phien-ban') ?? undefined,
    colorId: params.get('mau') ?? undefined,
    batteryOption: params.get('pin') === 'Buy' ? 'Buy' : 'Rent',
  }

  return (
    <div className="pt-16 md:pt-[72px]">
      <Seo
        title={type === 'Deposit' ? 'Đặt cọc xe VinFast' : 'Đăng ký lái thử VinFast'}
        description="Đăng ký lái thử miễn phí hoặc đặt cọc xe điện VinFast. Tư vấn viên liên hệ trong 24 giờ."
        path="/dang-ky"
      />
      <div className="container-page grid gap-12 py-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20 lg:py-20">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <motion.div variants={stagger(0.1)} initial="hidden" animate="show">
            <motion.p
              variants={fadeUp}
              className="text-brand text-sm font-semibold tracking-[0.18em] uppercase"
            >
              {type === 'Deposit' ? 'Đặt cọc' : 'Lái thử miễn phí'}
            </motion.p>
            <motion.h1 variants={fadeUp} className="text-display mt-4 text-4xl sm:text-5xl lg:text-6xl">
              {type === 'Deposit' ? 'Giữ chỗ chiếc xe của bạn' : 'Hẹn một buổi lái thử'}
            </motion.h1>
          </motion.div>

          <div className="bg-mist dark:bg-ink-card relative mt-10 aspect-[4/3] overflow-hidden rounded-3xl">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.img
                key={car?.cardImage ?? 'default'}
                src={car?.cardImage ?? '/images/home/showroom.webp'}
                alt={car?.name ?? 'Showroom VinFast'}
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: easeOutExpo }}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </AnimatePresence>
            {car && (
              <p className="absolute bottom-4 left-4 rounded-full bg-black/55 px-4 py-2 text-sm font-medium text-white backdrop-blur-md">
                {car.name}
              </p>
            )}
          </div>

          <ol className="mt-10 space-y-5">
            {STEPS[type].map((s, i) => (
              <li key={s} className="flex items-center gap-4">
                <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-full font-semibold">
                  {i + 1}
                </span>
                <span className="text-[15px] text-neutral-700 dark:text-neutral-300">{s}</span>
              </li>
            ))}
          </ol>
        </aside>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: easeOutExpo, delay: 0.15 }}
          className="rounded-[28px] border border-neutral-200 p-6 sm:p-10 dark:border-white/10"
        >
          <RegistrationForm
            defaults={defaults}
            onTypeChange={setType}
            onCarChange={setSlug}
            onSuccess={setResult}
          />
        </motion.div>
      </div>
      <SuccessDialog result={result} onClose={() => setResult(null)} />
    </div>
  )
}
