import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Seo } from '@/components/common/seo'
import { Logo } from '@/components/layout/logo'
import { Button } from '@/components/ui/button'
import { easeOutExpo } from '@/lib/motion'

export default function NotFoundPage({ message }: { message?: string }) {
  return (
    <section className="container-page grid min-h-[90vh] place-items-center pt-24 pb-16 text-center">
      <Seo title="Không tìm thấy trang" description="Trang bạn tìm không tồn tại." noindex />
      <div>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: easeOutExpo }}
          className="relative mx-auto w-fit"
        >
          <p
            className="text-display text-[9rem] leading-none text-neutral-100 sm:text-[14rem] dark:text-white/[0.06]"
            aria-hidden
          >
            404
          </p>
          <Logo variant="mark" className="text-brand absolute inset-0 m-auto h-16 w-auto sm:h-24" />
        </motion.div>
        <h1 className="text-display mt-6 text-3xl sm:text-5xl">Lạc đường rồi</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-neutral-600 dark:text-neutral-400">
          {message ?? 'Trang bạn tìm không tồn tại hoặc đã được di chuyển.'}
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/">
              <ArrowLeft /> Về trang chủ
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/o-to">Xem các mẫu xe</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
