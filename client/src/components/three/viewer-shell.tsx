import { Rotate3d } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ErrorBoundary } from '@/components/common/error-boundary'
import { isWebGLAvailable } from '@/lib/webgl'
import { cn } from '@/lib/utils'
import type { CarViewerProps } from './types'

const CarViewer = lazy(() => import('./car-viewer'))

/**
 * Chỉ tải three.js + model khi khung viewer sắp lọt vào màn hình.
 * Không có WebGL hoặc model lỗi: hiện ảnh tĩnh thay thế.
 */
export function ViewerShell(props: CarViewerProps & { hint?: boolean }) {
  const { posterUrl, posterAlt, className, hint = true } = props
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [webgl] = useState(isWebGLAvailable)

  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: '400px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [near])

  const poster = (
    <img
      src={posterUrl}
      alt={posterAlt}
      className="h-full w-full rounded-[inherit] object-cover"
      loading="lazy"
    />
  )

  return (
    <div ref={ref} className={cn('relative', className)}>
      {!webgl ? (
        <Fallback>{poster}</Fallback>
      ) : near ? (
        <ErrorBoundary fallback={<Fallback>{poster}</Fallback>}>
          <Suspense fallback={null}>
            <CarViewer {...props} className="absolute inset-0" />
          </Suspense>
          {hint && (
            <div className="pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/55 px-4 py-2 text-xs font-medium text-white backdrop-blur-md">
              <Rotate3d className="size-4" aria-hidden /> Kéo để xoay 360°
            </div>
          )}
        </ErrorBoundary>
      ) : null}
    </div>
  )
}

function Fallback({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
      {children}
      <p className="absolute bottom-4 left-4 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white backdrop-blur-md">
        Thiết bị không hỗ trợ xem 3D: đang hiển thị ảnh
      </p>
    </div>
  )
}
