import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useCar, useCars } from '@/api/queries'
import { Seo } from '@/components/common/seo'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber, formatVnd } from '@/lib/format'
import { fadeUp, stagger } from '@/lib/motion'
import type { CarDetail } from '@/types/api'

const ROWS: { label: string; get: (c: CarDetail) => string }[] = [
  { label: 'Giá từ (thuê pin)', get: (c) => formatVnd(c.priceFrom) },
  { label: 'Loại xe', get: (c) => c.type },
  { label: 'Số chỗ', get: (c) => `${c.seats} chỗ` },
  { label: 'Quãng đường tối đa', get: (c) => `${formatNumber(c.rangeKm)} km` },
  { label: 'Công suất tối đa', get: (c) => `${Math.max(...c.versions.map((v) => v.powerKw))} kW` },
  { label: 'Mô-men xoắn', get: (c) => `${Math.max(...c.versions.map((v) => v.torqueNm))} Nm` },
  {
    label: 'Tăng tốc 0–100 km/h',
    get: (c) => `${formatNumber(Math.min(...c.versions.map((v) => v.acceleration)), 1)} giây`,
  },
  { label: 'Phiên bản', get: (c) => c.versions.map((v) => v.name).join(', ') },
  { label: 'Số màu sơn', get: (c) => `${c.colors.length} màu` },
  { label: 'Đặt cọc', get: (c) => formatVnd(c.depositAmount) },
]

export default function ComparePage() {
  const cars = useCars()
  const [a, setA] = useState('vf-6')
  const [b, setB] = useState('vf-7')
  const carA = useCar(a)
  const carB = useCar(b)
  const pair = [carA.data, carB.data]

  return (
    <div className="pt-16 md:pt-[72px]">
      <Seo
        title="So sánh xe VinFast"
        description="So sánh giá, quãng đường, công suất và trang bị giữa hai mẫu xe VinFast."
        path="/so-sanh"
      />
      <section className="container-page py-16 md:py-24">
        <motion.div variants={stagger(0.1)} initial="hidden" animate="show" className="mb-12">
          <motion.p
            variants={fadeUp}
            className="text-brand text-sm font-semibold tracking-[0.18em] uppercase"
          >
            So sánh
          </motion.p>
          <motion.h1 variants={fadeUp} className="text-display mt-4 text-5xl sm:text-6xl">
            Đặt hai mẫu xe cạnh nhau
          </motion.h1>
        </motion.div>

        <div className="grid grid-cols-2 gap-4 md:gap-8">
          {[
            { value: a, set: setA, q: carA, label: 'Xe thứ nhất' },
            { value: b, set: setB, q: carB, label: 'Xe thứ hai' },
          ].map((col) => (
            <div key={col.label}>
              <Select value={col.value} onChange={(e) => col.set(e.target.value)} aria-label={col.label}>
                {cars.data?.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                )) ?? <option value={col.value}>{col.value}</option>}
              </Select>
              <div className="bg-mist dark:bg-ink-card mt-5 aspect-[4/3] overflow-hidden rounded-3xl">
                {col.q.data ? (
                  <motion.img
                    key={col.q.data.slug}
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.8 }}
                    src={col.q.data.cardImage}
                    alt={col.q.data.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Skeleton className="h-full rounded-none" />
                )}
              </div>
              {col.q.data && (
                <Button asChild size="sm" variant="outline" className="mt-4">
                  <Link to={`/xe/${col.q.data.slug}`}>Xem chi tiết</Link>
                </Button>
              )}
            </div>
          ))}
        </div>

        <dl className="mt-12">
          {ROWS.map((r) => (
            <div key={r.label} className="border-b border-neutral-200 py-5 dark:border-white/10">
              <dt className="mb-2 text-sm text-neutral-500">{r.label}</dt>
              <div className="grid grid-cols-2 gap-4 md:gap-8">
                {pair.map((c, i) => (
                  <dd key={i} className="text-lg font-medium">
                    {c ? r.get(c) : <Skeleton className="h-6 w-24" />}
                  </dd>
                ))}
              </div>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
