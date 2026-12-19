import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type AnimationPlaybackControls,
} from 'framer-motion'
import { ArrowRight, ChevronDown, Pause, Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { HERO_SLIDES } from '@/data/home'
import { useLenis } from '@/hooks/smooth-scroll'
import { easeOutExpo } from '@/lib/motion'
import { cn } from '@/lib/utils'

const DURATION = 7000

export function HeroCarousel() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const reduce = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const lenis = useLenis()

  const slide = HERO_SLIDES[index]!
  const isPaused = paused || userPaused

  const go = useCallback((i: number) => setIndex((i + HERO_SLIDES.length) % HERO_SLIDES.length), [])

  // Một đồng hồ duy nhất điều khiển cả thanh tiến trình lẫn việc chuyển slide.
  // Tạm dừng khi rê chuột/focus vào hero, khi tab bị ẩn, hoặc khi người dùng bấm nút dừng.
  const progress = useMotionValue(0)
  const playback = useRef<AnimationPlaybackControls | null>(null)
  const pausedRef = useRef(isPaused)

  useEffect(() => {
    progress.set(0)
    const controls = animate(progress, 1, {
      duration: DURATION / 1000,
      ease: 'linear',
      onComplete: () => go(index + 1),
    })
    if (pausedRef.current) controls.pause()
    playback.current = controls
    return () => controls.stop()
  }, [index, go, progress])

  useEffect(() => {
    pausedRef.current = isPaused
    if (isPaused) playback.current?.pause()
    else playback.current?.play()
  }, [isPaused])

  useEffect(() => {
    const onVis = () => setPaused(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // Nội dung trôi lên và mờ dần khi bắt đầu cuộn
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '-35%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0])
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])

  const scrollNext = () => {
    const next = sectionRef.current?.nextElementSibling as HTMLElement | null
    if (!next) return
    if (lenis) lenis.scrollTo(next, { duration: 1.6 })
    else next.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section
      ref={sectionRef}
      className="bg-ink relative h-[100svh] min-h-[620px] overflow-hidden text-white"
      aria-roledescription="carousel"
      aria-label="Mẫu xe nổi bật"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <motion.div className="absolute inset-0" style={reduce ? undefined : { y: imageY }}>
        <AnimatePresence initial={false}>
          <motion.div
            key={slide.id}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 1.4, ease: easeOutExpo } }}
            exit={{ opacity: 0, transition: { duration: 1.2, delay: 0.15 } }}
          >
            <motion.img
              src={slide.image}
              alt={slide.alt}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              decoding="async"
              className="h-full w-full object-cover"
              style={{ objectPosition: slide.objectPosition }}
              initial={reduce ? false : { scale: 1.14 }}
              animate={reduce ? undefined : { scale: 1.02 }}
              transition={{ duration: DURATION / 1000 + 1.5, ease: 'linear' }}
            />
          </motion.div>
        </AnimatePresence>
        {/* Lớp phủ để chữ luôn đọc rõ */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/40" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-transparent to-transparent" />
      </motion.div>

      <motion.div
        className="container-page relative z-10 flex h-full flex-col justify-end pb-36 md:pb-40"
        style={reduce ? undefined : { y: contentY, opacity: contentOpacity }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial="hidden"
            animate="show"
            exit="exit"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.12, delayChildren: 0.35 } },
              exit: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
            }}
            className="max-w-4xl"
            aria-live="polite"
          >
            <HeroLine className="mb-5 text-sm font-semibold tracking-[0.22em] text-white/80 uppercase">
              {slide.eyebrow}
            </HeroLine>
            <h1 className="text-display text-[2.75rem] sm:text-6xl lg:text-[5.5rem]">
              {slide.title.split('\n').map((line) => (
                <span key={line} className="block overflow-hidden pb-[0.08em]">
                  <motion.span
                    className="block"
                    variants={{
                      hidden: { y: '105%' },
                      show: { y: '0%', transition: { duration: 1.1, ease: easeOutExpo } },
                      exit: { y: '-105%', transition: { duration: 0.5, ease: [0.7, 0, 0.84, 0] } },
                    }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>
            <HeroLine className="mt-6 max-w-xl text-lg text-white/80 sm:text-xl">{slide.subtitle}</HeroLine>
            <HeroLine className="mt-10 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="light">
                <Link to={slide.to}>
                  Khám phá <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="glass">
                <Link to="/dang-ky?loai=lai-thu">Đăng ký lái thử</Link>
              </Button>
            </HeroLine>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Chỉ báo slide kèm tiến trình */}
      <div className="absolute inset-x-0 bottom-0 z-10">
        <div className="container-page flex items-end justify-between gap-6 pb-8">
          <div className="flex flex-1 gap-3 sm:max-w-xl" role="tablist" aria-label="Chọn slide">
            {HERO_SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`${s.eyebrow} (${i + 1}/${HERO_SLIDES.length})`}
                onClick={() => go(i)}
                className="group flex-1 py-3 text-left"
              >
                <span
                  className={cn(
                    'mb-3 hidden text-xs font-medium tracking-wide transition-colors sm:block',
                    i === index ? 'text-white' : 'text-white/50 group-hover:text-white/80',
                  )}
                >
                  {s.eyebrow.replace('VinFast ', '')}
                </span>
                <span className="block h-[2px] overflow-hidden rounded-full bg-white/25">
                  {i === index ? (
                    <motion.span className="block h-full origin-left bg-white" style={{ scaleX: progress }} />
                  ) : (
                    <span className={cn('block h-full bg-white', i < index ? 'w-full opacity-60' : 'w-0')} />
                  )}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? 'Tiếp tục tự chuyển slide' : 'Tạm dừng tự chuyển slide'}
              className="grid size-11 place-items-center rounded-full border border-white/30 backdrop-blur-md transition hover:bg-white/15"
            >
              {userPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
            </button>
            <button
              type="button"
              onClick={scrollNext}
              aria-label="Cuộn xuống nội dung tiếp theo"
              className="hidden size-11 place-items-center rounded-full border border-white/30 backdrop-blur-md transition hover:bg-white/15 sm:grid"
            >
              <motion.span
                animate={reduce ? undefined : { y: [0, 4, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ChevronDown className="size-5" />
              </motion.span>
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function HeroLine({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 28 },
        show: { opacity: 1, y: 0, transition: { duration: 1, ease: easeOutExpo } },
        exit: { opacity: 0, y: -16, transition: { duration: 0.35 } },
      }}
    >
      {children}
    </motion.div>
  )
}
