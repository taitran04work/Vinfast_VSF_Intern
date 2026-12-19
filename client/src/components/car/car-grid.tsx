import * as Tabs from '@radix-ui/react-tabs'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useCars } from '@/api/queries'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { CarType } from '@/types/api'
import { CarCard } from './car-card'

type Filter = 'all' | CarType
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'SUV', label: 'SUV' },
  { value: 'Mini', label: 'Mini' },
  { value: 'MPV', label: 'MPV' },
]

/** Lưới xe có tab lọc theo loại: dữ liệu từ GET /api/cars?type= */
export function CarGrid({ limit }: { limit?: number }) {
  const [filter, setFilter] = useState<Filter>('all')
  const { data, isPending, isError, refetch, isFetching } = useCars(filter === 'all' ? undefined : filter)
  const cars = limit ? data?.slice(0, limit) : data

  return (
    <Tabs.Root value={filter} onValueChange={(v) => setFilter(v as Filter)}>
      <LayoutGroup id="car-filter">
        <Tabs.List
          aria-label="Lọc theo loại xe"
          className="bg-mist dark:bg-ink-card inline-flex rounded-full p-1.5"
        >
          {FILTERS.map((f) => (
            <Tabs.Trigger
              key={f.value}
              value={f.value}
              className={cn(
                'relative rounded-full px-5 py-2.5 text-[15px] font-medium transition-colors duration-300 sm:px-6',
                filter === f.value
                  ? 'dark:text-ink text-white'
                  : 'hover:text-ink text-neutral-600 dark:text-neutral-400 dark:hover:text-white',
              )}
            >
              {filter === f.value && (
                <motion.span
                  layoutId="filter-pill"
                  className="bg-ink absolute inset-0 rounded-full dark:bg-white"
                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                />
              )}
              <span className="relative">{f.label}</span>
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      </LayoutGroup>

      <Tabs.Content value={filter} forceMount className="mt-12 outline-none" tabIndex={-1}>
        {isError ? (
          <div className="rounded-3xl border border-dashed border-neutral-300 p-12 text-center dark:border-neutral-700">
            <p className="text-lg font-medium">Chưa tải được danh sách xe.</p>
            <p className="mt-2 text-neutral-500">
              Hãy kiểm tra backend đã chạy (dotnet watch run) rồi thử lại.
            </p>
            <Button className="mt-6" variant="outline" onClick={() => refetch()} disabled={isFetching}>
              <RotateCcw /> Thử lại
            </Button>
          </div>
        ) : (
          <motion.div
            layout
            className="grid gap-x-6 gap-y-14 sm:grid-cols-2 xl:grid-cols-3"
            aria-busy={isPending}
          >
            {isPending ? (
              Array.from({ length: 3 }, (_, i) => (
                <div key={i}>
                  <Skeleton className="aspect-[4/3] rounded-3xl" />
                  <Skeleton className="mt-5 h-7 w-2/5" />
                  <Skeleton className="mt-2 h-5 w-3/5" />
                </div>
              ))
            ) : (
              <AnimatePresence mode="popLayout">
                {cars?.map((car, i) => (
                  <CarCard key={car.slug} car={car} priority={i < 3} />
                ))}
              </AnimatePresence>
            )}
          </motion.div>
        )}
      </Tabs.Content>
    </Tabs.Root>
  )
}
