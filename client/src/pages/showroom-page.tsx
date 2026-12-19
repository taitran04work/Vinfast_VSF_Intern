import { AnimatePresence, motion } from 'framer-motion'
import { Clock, MapPin, Phone, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ParallaxImage } from '@/components/common/parallax-image'
import { Seo } from '@/components/common/seo'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/field'
import { SHOWROOMS } from '@/data/showrooms'
import { easeOutExpo, fadeUp, stagger } from '@/lib/motion'

export default function ShowroomPage() {
  const [province, setProvince] = useState('')
  const [q, setQ] = useState('')
  const provinces = useMemo(() => [...new Set(SHOWROOMS.map((s) => s.province))], [])
  const list = SHOWROOMS.filter(
    (s) =>
      (!province || s.province === province) &&
      (!q || `${s.name} ${s.address}`.toLowerCase().includes(q.trim().toLowerCase())),
  )

  return (
    <>
      <Seo
        title="Hệ thống showroom VinFast"
        description="Tìm showroom và xưởng dịch vụ VinFast gần bạn trên toàn quốc."
        path="/showroom"
      />
      <section className="relative isolate flex min-h-[70vh] items-end overflow-hidden text-white">
        <ParallaxImage
          src="/images/home/showroom.webp"
          alt="Đại lý VinFast"
          className="absolute inset-0 -z-10"
          priority
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/30 to-black/40" />
        <motion.div
          variants={stagger(0.1, 0.2)}
          initial="hidden"
          animate="show"
          className="container-page pt-32 pb-16"
        >
          <motion.p
            variants={fadeUp}
            className="text-sm font-semibold tracking-[0.18em] text-white/75 uppercase"
          >
            Showroom & dịch vụ
          </motion.p>
          <motion.h1 variants={fadeUp} className="text-display mt-4 max-w-3xl text-5xl sm:text-7xl">
            Luôn có VinFast gần bạn
          </motion.h1>
        </motion.div>
      </section>

      <section className="container-page py-16 md:py-24">
        <div className="grid gap-4 sm:grid-cols-[1fr_280px]">
          <div className="relative">
            <label htmlFor="showroom-q" className="sr-only">
              Tìm showroom
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-neutral-400"
              aria-hidden
            />
            <Input
              id="showroom-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên hoặc địa chỉ"
              className="pl-12"
            />
          </div>
          <Select
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            aria-label="Lọc theo tỉnh/thành"
          >
            <option value="">Tất cả tỉnh/thành</option>
            {provinces.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
        </div>
        <p className="mt-6 text-sm text-neutral-500" aria-live="polite">
          {list.length} showroom · dữ liệu minh hoạ
        </p>

        <motion.ul layout className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((s) => (
              <motion.li
                key={s.id}
                layout
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.6, ease: easeOutExpo }}
                className="bg-mist dark:bg-ink-card flex flex-col rounded-3xl p-7"
              >
                <p className="text-brand text-xs font-semibold tracking-[0.14em] uppercase">{s.province}</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight">{s.name}</h2>
                <ul className="mt-5 space-y-2.5 text-[15px] text-neutral-600 dark:text-neutral-400">
                  <li className="flex gap-3">
                    <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> {s.address}
                  </li>
                  <li className="flex gap-3">
                    <Clock className="mt-0.5 size-4 shrink-0" aria-hidden /> {s.hours}
                  </li>
                  <li className="flex gap-3">
                    <Phone className="mt-0.5 size-4 shrink-0" aria-hidden /> {s.phone}
                  </li>
                </ul>
                <div className="mt-5 flex flex-wrap gap-2">
                  {s.services.map((x) => (
                    <span
                      key={x}
                      className="rounded-full bg-white px-3 py-1 text-xs font-medium dark:bg-white/10"
                    >
                      {x}
                    </span>
                  ))}
                </div>
                <Button asChild variant="outline" size="sm" className="mt-6 w-fit">
                  <Link to="/dang-ky?loai=lai-thu">Đặt lịch lái thử</Link>
                </Button>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      </section>
    </>
  )
}
