import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ParallaxImage } from '@/components/common/parallax-image'
import { Button } from '@/components/ui/button'
import { fadeUp, stagger } from '@/lib/motion'

export function PromoBanner() {
  return (
    <section className="relative isolate overflow-hidden text-white" aria-label="Ưu đãi">
      <ParallaxImage
        src="/images/home/slide-vf9.webp"
        alt="VinFast VF 9 màu đỏ"
        className="absolute inset-0 -z-10"
        strength={10}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/45 to-black/10" />
      <motion.div
        className="container-page flex min-h-[78vh] flex-col justify-center py-28"
        variants={stagger(0.12)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.4 }}
      >
        <motion.p
          variants={fadeUp}
          className="bg-brand mb-5 inline-flex w-fit rounded-full px-4 py-1.5 text-sm font-semibold"
        >
          Ưu đãi tháng 12
        </motion.p>
        <motion.h2 variants={fadeUp} className="text-display max-w-3xl text-4xl sm:text-6xl lg:text-7xl">
          Lệ phí trước bạ 0% cho ô tô điện
        </motion.h2>
        <motion.p variants={fadeUp} className="mt-6 max-w-xl text-lg text-white/80">
          Áp dụng theo chính sách hiện hành dành cho ô tô điện chạy pin. Kết hợp thuê pin linh hoạt để tối ưu
          chi phí ngay từ ngày đầu.
        </motion.p>
        <motion.div variants={fadeUp} className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg" variant="light">
            <Link to="/dang-ky?loai=dat-coc">
              Đặt cọc ngay <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="glass">
            <Link to="/xe/vf-9">Khám phá VF 9</Link>
          </Button>
        </motion.div>
      </motion.div>
    </section>
  )
}
