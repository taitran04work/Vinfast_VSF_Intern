import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { MAIN_NAV } from '@/data/nav'
import { useLenis } from '@/hooks/smooth-scroll'
import { useTheme } from '@/hooks/theme'
import { useScrolled } from '@/hooks/use-scrolled'
import { easeOutExpo } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Logo } from './logo'

/** Trang có ảnh tràn viền ở đầu: navbar trong suốt, chữ trắng cho tới khi cuộn */
const OVERLAY_ROUTES = [/^\/$/, /^\/xe\/[^/]+$/]

export function Navbar() {
  const scrolled = useScrolled(40)
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const { theme, toggle } = useTheme()
  const lenis = useLenis()

  // Đóng menu di động khi chuyển trang (điều chỉnh state ngay trong render, không cần effect)
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }
  const overlay = OVERLAY_ROUTES.some((r) => r.test(pathname)) && !scrolled && !open

  useEffect(() => {
    if (open) lenis?.stop()
    else lenis?.start()
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, lenis])

  return (
    <>
      <a
        href="#main"
        className="bg-brand fixed top-3 left-3 z-[200] -translate-y-20 rounded-full px-4 py-2 text-sm text-white focus:translate-y-0"
      >
        Bỏ qua tới nội dung
      </a>
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1, ease: easeOutExpo, delay: 0.15 }}
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color,backdrop-filter] duration-500',
          overlay
            ? 'bg-transparent text-white'
            : 'text-ink dark:bg-ink/70 border-b border-black/[0.04] bg-white/70 shadow-[0_1px_0_rgb(0_0_0/0.02)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.06] dark:text-white',
        )}
      >
        <div className="container-page flex h-16 items-center justify-between gap-6 md:h-[72px]">
          <Link to="/" aria-label="VinFast – Trang chủ" className="shrink-0 rounded-md">
            <Logo className="h-[18px] w-auto md:h-5" />
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {MAIN_NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'relative rounded-full px-4 py-2 text-[15px] font-medium transition-colors',
                        overlay ? 'hover:bg-white/15' : 'hover:bg-black/5 dark:hover:bg-white/10',
                        isActive &&
                          !item.to.includes('?') &&
                          (overlay ? 'bg-white/15' : 'bg-black/5 dark:bg-white/10'),
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              className={cn(
                'grid size-10 place-items-center rounded-full transition-colors',
                overlay ? 'hover:bg-white/15' : 'hover:bg-black/5 dark:hover:bg-white/10',
              )}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
                </motion.span>
              </AnimatePresence>
            </button>
            <Button
              asChild
              size="sm"
              variant={overlay ? 'light' : 'primary'}
              className="hidden h-10 px-5 sm:inline-flex"
            >
              <Link to="/dang-ky?loai=dat-coc">Đặt cọc</Link>
            </Button>
            <button
              type="button"
              className={cn(
                'grid size-10 place-items-center rounded-full lg:hidden',
                overlay ? 'hover:bg-white/15' : 'hover:bg-black/5 dark:hover:bg-white/10',
              )}
              aria-label={open ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="dark:bg-ink fixed inset-0 z-40 bg-white pt-20 lg:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.7, ease: easeOutExpo }}
          >
            <nav aria-label="Menu di động" className="container-page flex h-full flex-col pb-10">
              <motion.ul
                className="flex flex-col"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } } }}
              >
                {[{ label: 'Trang chủ', to: '/' }, ...MAIN_NAV].map((item) => (
                  <motion.li
                    key={item.to}
                    variants={{
                      hidden: { opacity: 0, y: 24 },
                      show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: easeOutExpo } },
                    }}
                    className="border-b border-neutral-100 dark:border-white/10"
                  >
                    <Link
                      to={item.to}
                      className="flex items-center justify-between py-5 text-3xl font-semibold tracking-tight"
                    >
                      {item.label}
                      <ArrowRight className="size-6 text-neutral-400" />
                    </Link>
                  </motion.li>
                ))}
              </motion.ul>
              <div className="mt-auto grid gap-3">
                <Button asChild size="lg">
                  <Link to="/dang-ky?loai=dat-coc">Đặt cọc ngay</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/dang-ky?loai=lai-thu">Đăng ký lái thử</Link>
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
