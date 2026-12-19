import { LINEUP } from '@/data/lineup'

/** Dải tên mẫu xe chạy ngang liên tục */
export function MarqueeBand() {
  const items = [...LINEUP, ...LINEUP]
  return (
    <div className="overflow-hidden border-y border-neutral-200 py-6 dark:border-white/10" aria-hidden>
      <div className="animate-marquee flex w-max gap-16 whitespace-nowrap motion-reduce:animate-none">
        {[...items, ...items].map((c, i) => (
          <span
            key={i}
            className="flex items-center gap-16 text-4xl font-semibold tracking-tight text-neutral-300 sm:text-6xl dark:text-neutral-700"
          >
            VinFast {c.name}
            <span className="bg-brand size-2.5 rounded-full" />
          </span>
        ))}
      </div>
    </div>
  )
}
