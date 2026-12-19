import { motion } from 'framer-motion'
import { ArrowRight, CalendarCheck, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ParallaxImage } from '@/components/common/parallax-image'
import { Button } from '@/components/ui/button'
import { fadeUp, slideLeft, slideRight, stagger } from '@/lib/motion'

export function TestDriveCta() {
  return (
    <section className="container-page py-28 md:py-36">
      <div className="bg-mist dark:bg-ink-card grid items-center gap-10 overflow-hidden rounded-[32px] p-5 md:grid-cols-2 md:gap-0 md:p-0">
        <motion.div
          variants={slideRight}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="h-full"
        >
          <ParallaxImage
            src="/images/home/charging-taxis.webp"
            alt="Xe VinFast đang sạc tại trạm sạc"
            className="aspect-[4/3] h-full rounded-3xl md:aspect-auto md:min-h-[560px] md:rounded-none"
            strength={8}
          />
        </motion.div>
        <motion.div
          variants={stagger(0.1)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          className="px-3 pb-6 md:px-14 md:py-16 lg:px-20"
        >
          <motion.p
            variants={fadeUp}
            className="text-brand mb-4 text-sm font-semibold tracking-[0.18em] uppercase"
          >
            Lái thử miễn phí
          </motion.p>
          <motion.h2 variants={fadeUp} className="text-display text-4xl sm:text-5xl">
            Cảm nhận khác biệt sau tay lái
          </motion.h2>
          <motion.p
            variants={fadeUp}
            className="mt-6 text-lg leading-relaxed text-neutral-600 dark:text-neutral-400"
          >
            Chọn mẫu xe, ngày và tỉnh thành phù hợp. Tư vấn viên sẽ liên hệ xác nhận lịch trong vòng 24 giờ.
          </motion.p>
          <motion.ul variants={slideLeft} className="mt-8 space-y-3 text-[15px]">
            <li className="flex items-center gap-3">
              <CalendarCheck className="text-brand size-5" aria-hidden /> Đặt lịch linh hoạt trong 90 ngày tới
            </li>
            <li className="flex items-center gap-3">
              <MapPin className="text-brand size-5" aria-hidden /> Showroom tại 34 tỉnh thành
            </li>
          </motion.ul>
          <motion.div variants={fadeUp} className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/dang-ky?loai=lai-thu">
                Đăng ký lái thử <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/showroom">Tìm showroom</Link>
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
