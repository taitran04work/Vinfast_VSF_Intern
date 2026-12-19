import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Expand } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { fadeUp, stagger } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { CarImage } from '@/types/api'

// 6 ảnh trên lưới 3 cột: 1 ảnh lớn 2×2 + 5 ảnh nhỏ, không chừa ô trống
const LAYOUT = ['col-span-2 md:row-span-2', '', '', '', '', 'col-span-2 md:col-span-1']

export function Gallery({ images, carName }: { images: CarImage[]; carName: string }) {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <>
      <motion.ul
        className="grid auto-rows-[200px] grid-cols-2 gap-3 md:auto-rows-[280px] md:grid-cols-3 md:gap-4"
        variants={stagger(0.07)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
      >
        {images.map((img, i) => (
          <motion.li key={img.url} variants={fadeUp} className={cn(LAYOUT[i])}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group bg-mist dark:bg-ink-card relative h-full w-full overflow-hidden rounded-3xl"
              aria-label={`Xem ảnh lớn: ${img.alt}`}
            >
              <img
                src={img.url}
                alt={img.alt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-[1.4s] ease-(--ease-out-expo) group-hover:scale-105"
              />
              <span className="absolute right-3 bottom-3 grid size-10 place-items-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                <Expand className="size-4" aria-hidden />
              </span>
            </button>
          </motion.li>
        ))}
      </motion.ul>
      <Lightbox images={images} index={open} onIndex={setOpen} carName={carName} />
    </>
  )
}

function Lightbox({
  images,
  index,
  onIndex,
  carName,
}: {
  images: CarImage[]
  index: number | null
  onIndex: (i: number | null) => void
  carName: string
}) {
  const [dir, setDir] = useState(1)
  const go = useCallback(
    (d: number) => {
      if (index === null) return
      setDir(d)
      onIndex((index + d + images.length) % images.length)
    },
    [index, images.length, onIndex],
  )

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, go])

  const img = index !== null ? images[index] : undefined

  return (
    <Dialog open={index !== null} onOpenChange={(o) => !o && onIndex(null)}>
      <DialogContent
        className="max-w-6xl bg-black p-0 text-white sm:p-0 dark:bg-black"
        aria-describedby="lightbox-desc"
      >
        <DialogTitle className="sr-only">Thư viện ảnh {carName}</DialogTitle>
        <div className="relative aspect-[3/2] overflow-hidden rounded-3xl">
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            {img && (
              <motion.img
                key={img.url}
                src={img.url}
                alt={img.alt}
                custom={dir}
                variants={{
                  enter: (d: number) => ({ x: `${d * 12}%`, opacity: 0 }),
                  center: { x: 0, opacity: 1 },
                  exit: (d: number) => ({ x: `${d * -12}%`, opacity: 0 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 h-full w-full object-cover"
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60) go(1)
                  else if (info.offset.x > 60) go(-1)
                }}
              />
            )}
          </AnimatePresence>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Ảnh trước"
            className="absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 backdrop-blur-md transition hover:bg-black/70"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Ảnh tiếp theo"
            className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 backdrop-blur-md transition hover:bg-black/70"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
        <DialogDescription
          id="lightbox-desc"
          className="flex justify-between px-6 py-4 text-sm text-neutral-300 dark:text-neutral-300"
        >
          <span>{img?.alt}</span>
          <span className="tabular-nums">
            {index !== null ? index + 1 : 0}/{images.length}
          </span>
        </DialogDescription>
      </DialogContent>
    </Dialog>
  )
}
