import { AnimatePresence, motion } from 'framer-motion'
import { Suspense } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { ErrorBoundary } from '@/components/common/error-boundary'
import { useLenis } from '@/hooks/smooth-scroll'
import { easeOutExpo } from '@/lib/motion'
import { ErrorScreen } from './error-screen'
import { Footer } from './footer'
import { Navbar } from './navbar'
import { PageLoader } from './page-loader'

export function Layout() {
  const location = useLocation()
  // Giữ nguyên nội dung trang cũ trong lúc nó mờ dần (Outlet sẽ đổi ngay sang trang mới)
  const outlet = useOutlet()
  const lenis = useLenis()

  const scrollTop = () => {
    if (location.hash) return
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
    else window.scrollTo(0, 0)
  }

  return (
    <>
      <Navbar />
      <AnimatePresence mode="wait" initial={false} onExitComplete={scrollTop}>
        <motion.main
          id="main"
          key={location.pathname}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease: easeOutExpo } }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          className="min-h-[70vh]"
        >
          <ErrorBoundary fallback={(reset) => <ErrorScreen onRetry={reset} />}>
            <Suspense fallback={<PageLoader />}>{outlet}</Suspense>
          </ErrorBoundary>
        </motion.main>
      </AnimatePresence>
      <Footer />
    </>
  )
}
