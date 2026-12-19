import { Logo } from './logo'

export function PageLoader() {
  return (
    <div className="grid min-h-[80vh] place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-6">
        <Logo variant="mark" className="h-10 w-auto animate-pulse text-neutral-300 dark:text-neutral-700" />
        <span className="sr-only">Đang tải…</span>
      </div>
    </div>
  )
}
