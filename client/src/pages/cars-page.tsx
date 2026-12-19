import { motion } from 'framer-motion'
import { CarGrid } from '@/components/car/car-grid'
import { Seo } from '@/components/common/seo'
import { fadeUp, stagger } from '@/lib/motion'

export default function CarsPage() {
  return (
    <div className="pt-16 md:pt-[72px]">
      <Seo
        title="Ô tô điện VinFast"
        description="Toàn bộ dải ô tô điện VinFast: SUV, Mini eSUV và MPV. So sánh giá, quãng đường và số chỗ."
        path="/o-to"
      />
      <section className="container-page py-16 md:py-24">
        <motion.div variants={stagger(0.1)} initial="hidden" animate="show" className="mb-14 max-w-3xl">
          <motion.p
            variants={fadeUp}
            className="text-brand text-sm font-semibold tracking-[0.18em] uppercase"
          >
            Ô tô điện
          </motion.p>
          <motion.h1 variants={fadeUp} className="text-display mt-4 text-5xl sm:text-6xl lg:text-7xl">
            Toàn bộ dòng xe
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-6 text-lg text-neutral-600 dark:text-neutral-400">
            Giá niêm yết theo hình thức thuê pin, đã gồm VAT. Chọn một mẫu xe để xem 360°, thông số và cấu
            hình.
          </motion.p>
        </motion.div>
        <CarGrid />
      </section>
    </div>
  )
}
