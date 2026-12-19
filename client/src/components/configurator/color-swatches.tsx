import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { FINISH_LABEL } from '@/lib/labels'
import { formatVnd } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { CarColor } from '@/types/api'

interface Props {
  colors: CarColor[]
  value: number | null
  onChange: (id: number) => void
  size?: 'md' | 'lg'
  invert?: boolean
  showMeta?: boolean
  name?: string
}

function swatchStyle(c: CarColor) {
  const base = c.hex
  const accent = c.accentHex
  if (accent) return { background: `linear-gradient(180deg, ${accent} 0 34%, ${base} 34% 100%)` }
  if (c.finish === 'Matte') return { background: base }
  return {
    background: `radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.55), transparent 42%), ${base}`,
  }
}

function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return 0.299 * r + 0.587 * g + 0.114 * b > 170
}

/** Bộ chọn màu dạng radio-group: điều hướng được bằng phím mũi tên */
export function ColorSwatches({
  colors,
  value,
  onChange,
  size = 'md',
  invert,
  showMeta = true,
  name = 'color',
}: Props) {
  const selected = colors.find((c) => c.id === value)
  const dim = size === 'lg' ? 'size-12' : 'size-10'

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const delta =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? -1
          : 0
    if (!delta) return
    e.preventDefault()
    const next = colors[(i + delta + colors.length) % colors.length]!
    onChange(next.id)
    document.getElementById(`${name}-${next.id}`)?.focus()
  }

  return (
    <div>
      <div role="radiogroup" aria-label="Màu sơn ngoại thất" className="flex flex-wrap gap-3">
        {colors.map((c, i) => {
          const active = c.id === value
          return (
            <button
              key={c.id}
              id={`${name}-${c.id}`}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${c.name}${c.surcharge ? `, phụ phí ${formatVnd(c.surcharge)}` : ''}`}
              tabIndex={active || (value === null && i === 0) ? 0 : -1}
              onClick={() => onChange(c.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                'relative grid place-items-center rounded-full p-[3px] transition-transform duration-300 ease-(--ease-out-expo) hover:scale-110',
                dim,
              )}
            >
              {active && (
                <motion.span
                  layoutId={`${name}-ring`}
                  className={cn(
                    'absolute inset-0 rounded-full border-2',
                    invert ? 'border-white' : 'border-ink dark:border-white',
                  )}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <span
                className="relative h-full w-full rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
                style={swatchStyle(c)}
              />
              {active && (
                <Check
                  aria-hidden
                  className={cn('absolute size-4', isLight(c.hex) ? 'text-ink' : 'text-white')}
                  strokeWidth={3}
                />
              )}
            </button>
          )
        })}
      </div>
      {showMeta && selected && (
        <p
          className={cn(
            'mt-4 text-[15px]',
            invert ? 'text-neutral-300' : 'text-neutral-600 dark:text-neutral-400',
          )}
        >
          <span className={cn('font-semibold', invert ? 'text-white' : 'text-ink dark:text-white')}>
            {selected.name}
          </span>
          {' · '}
          {FINISH_LABEL[selected.finish]}
          {' · '}
          {selected.surcharge ? `+${formatVnd(selected.surcharge)}` : 'Không phụ phí'}
        </p>
      )}
    </div>
  )
}
