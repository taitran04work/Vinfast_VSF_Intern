import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { useLayoutEffect, useRef, useState } from 'react'
import { Reveal } from '@/components/common/reveal'
import { STORY_PANELS, type StoryPanel } from '@/data/home'

/**
 * Khối "cuộn dọc → trượt ngang": section được ghim lại, các panel trượt sang trái theo tiến độ cuộn.
 * Người dùng bật giảm chuyển động: hiển thị dạng danh sách dọc bình thường.
 */
export function HorizontalStory() {
  const reduce = useReducedMotion()
  return reduce ? <StaticStory /> : <PinnedStory />
}

function PinnedStory() {
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [distance, setDistance] = useState(0)

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return
    const measure = () => setDistance(Math.max(0, track.scrollWidth - window.innerWidth))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(track)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance])
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1])

  return (
    <section
      ref={sectionRef}
      className="bg-ink relative text-white"
      style={{ height: `calc(100vh + ${distance}px)` }}
      aria-label="Thiết kế và công nghệ"
    >
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className="container-page mb-10 flex items-end justify-between gap-6 md:mb-14">
          <div>
            <p className="text-brand-400 mb-4 text-sm font-semibold tracking-[0.18em] uppercase">
              Thiết kế & công nghệ
            </p>
            <h2 className="text-display max-w-2xl text-4xl sm:text-5xl lg:text-6xl">
              Tinh tế trong từng chi tiết
            </h2>
          </div>
          <div className="hidden w-48 md:block" aria-hidden>
            <div className="h-[2px] overflow-hidden rounded-full bg-white/15">
              <motion.div className="h-full origin-left bg-white" style={{ scaleX: bar }} />
            </div>
          </div>
        </div>

        <motion.div
          ref={trackRef}
          style={{ x }}
          className="flex w-max gap-6 pr-[8vw] pl-5 will-change-transform md:gap-10 md:pl-10 xl:pl-16"
        >
          {STORY_PANELS.map((p, i) => (
            <Panel key={p.id} panel={p} progress={scrollYProgress} index={i} />
          ))}
        </motion.div>
      </div>
    </section>
  )
}

function Panel({
  panel,
  progress,
  index,
}: {
  panel: StoryPanel
  progress: MotionValue<number>
  index: number
}) {
  // Ảnh trong mỗi panel trôi nhẹ ngược chiều để tạo chiều sâu
  const n = STORY_PANELS.length
  const imgX = useTransform(progress, [index / n - 0.3, (index + 1) / n + 0.3], ['8%', '-8%'])
  return (
    <article className="grid w-[86vw] shrink-0 gap-6 sm:w-[72vw] md:grid-cols-[1.35fr_1fr] md:items-end md:gap-10 lg:w-[62vw]">
      <div className="bg-ink-card relative aspect-[4/3] overflow-hidden rounded-3xl md:aspect-[3/2]">
        <motion.img
          src={panel.image}
          alt={panel.alt}
          loading="lazy"
          decoding="async"
          style={{ x: imgX, scale: 1.2 }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <div className="pb-2">
        <p className="text-brand-400 font-mono text-sm">{panel.index}</p>
        <h3 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{panel.title}</h3>
        <p className="mt-4 max-w-md text-base leading-relaxed text-neutral-400 sm:text-lg">{panel.body}</p>
      </div>
    </article>
  )
}

function StaticStory() {
  return (
    <section className="bg-ink py-28 text-white" aria-label="Thiết kế và công nghệ">
      <div className="container-page">
        <h2 className="text-display mb-14 text-4xl sm:text-5xl">Tinh tế trong từng chi tiết</h2>
        <div className="grid gap-14 md:grid-cols-2">
          {STORY_PANELS.map((p) => (
            <Reveal key={p.id}>
              <img
                src={p.image}
                alt={p.alt}
                loading="lazy"
                className="aspect-[3/2] w-full rounded-3xl object-cover"
              />
              <h3 className="mt-6 text-2xl font-semibold">{p.title}</h3>
              <p className="mt-3 text-neutral-400">{p.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
