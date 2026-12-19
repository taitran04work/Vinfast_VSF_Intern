import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useLenis } from '@/hooks/smooth-scroll'
import { cn } from '@/lib/utils'

export interface SectionLink {
  id: string
  label: string
}

/** Thanh mục lục dính dưới navbar, tự đánh dấu mục đang xem */
export function SectionNav({
  links,
  carName,
  slug,
}: {
  links: SectionLink[]
  carName: string
  slug: string
}) {
  const [active, setActive] = useState(links[0]?.id)
  const lenis = useLenis()

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-40% 0px -55% 0px' },
    )
    for (const l of links) {
      const el = document.getElementById(l.id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [links])

  const jump = (e: React.MouseEvent, id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    e.preventDefault()
    if (lenis) lenis.scrollTo(el, { offset: -128, duration: 1.4 })
    else el.scrollIntoView({ behavior: 'smooth' })
    history.replaceState(null, '', `#${id}`)
  }

  return (
    <div className="dark:bg-ink/80 sticky top-16 z-30 border-b border-black/5 bg-white/80 backdrop-blur-xl md:top-[72px] dark:border-white/10">
      <div className="container-page flex h-14 items-center justify-between gap-4">
        <span className="hidden shrink-0 font-semibold md:block">{carName}</span>
        <nav aria-label={`Mục lục ${carName}`} className="-mx-2 [scrollbar-width:none] overflow-x-auto">
          <ul className="flex gap-1 px-2">
            {links.map((l) => (
              <li key={l.id}>
                <a
                  href={`#${l.id}`}
                  onClick={(e) => jump(e, l.id)}
                  aria-current={active === l.id ? 'true' : undefined}
                  className={cn(
                    'relative block rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                    active === l.id
                      ? 'text-ink dark:text-white'
                      : 'hover:text-ink text-neutral-500 dark:hover:text-white',
                  )}
                >
                  {active === l.id && (
                    <motion.span
                      layoutId="section-pill"
                      className="absolute inset-0 rounded-full bg-black/5 dark:bg-white/10"
                      transition={{ type: 'spring', stiffness: 400, damping: 36 }}
                    />
                  )}
                  <span className="relative">{l.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <Button asChild size="sm" className="hidden shrink-0 sm:inline-flex">
          <Link to={`/xe/${slug}/cau-hinh`}>Đặt cọc</Link>
        </Button>
      </div>
    </div>
  )
}
