import { Environment, OrbitControls, PerformanceMonitor, Stage, useProgress } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { AnimatePresence, motion } from 'framer-motion'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { CarModel } from './car-model'
import type { CarViewerProps } from './types'

const IDLE_RESUME_MS = 7000

/**
 * Viewer 3D (được lazy-load). Môi trường "city" của drei là HDR potsdamer_platz_1k:
 * ở đây tự host file đó trong /public/hdr để không phụ thuộc CDN bên ngoài.
 */
export default function CarViewer({
  modelUrl,
  bodyMaterialName,
  accentMaterialName,
  paint,
  className,
  autoRotate = true,
  allowZoom = true,
}: CarViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [dpr, setDpr] = useState(1.75)
  const [rotating, setRotating] = useState(autoRotate)
  const idleTimer = useRef<number | undefined>(undefined)

  // Dừng render khi viewer ra khỏi màn hình: tiết kiệm GPU/pin, cuộn trang mượt hơn
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { rootMargin: '120px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => () => window.clearTimeout(idleTimer.current), [])

  const onStart = useCallback(() => {
    window.clearTimeout(idleTimer.current)
    setRotating(false)
  }, [])
  const onEnd = useCallback(() => {
    if (!autoRotate) return
    window.clearTimeout(idleTimer.current)
    idleTimer.current = window.setTimeout(() => setRotating(true), IDLE_RESUME_MS)
  }, [autoRotate])

  return (
    <div
      ref={containerRef}
      className={cn('viewer-touch relative h-full w-full', className)}
      data-lenis-prevent-wheel={allowZoom ? '' : undefined}
      role="img"
      aria-label="Mô hình 3D của xe. Kéo để xoay 360 độ, cuộn hoặc chụm hai ngón để phóng to."
    >
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, dpr]}
        shadows
        camera={{ position: [5.4, 1.7, 6.2], fov: 30, near: 0.1, far: 100 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.75)} />
        <Suspense fallback={null}>
          <Stage
            environment={null}
            intensity={0.35}
            preset="rembrandt"
            adjustCamera={1.0}
            shadows={{ type: 'contact', opacity: 0.6, blur: 2.6, far: 2.2 }}
          >
            <CarModel
              url={modelUrl}
              bodyMaterialName={bodyMaterialName}
              accentMaterialName={accentMaterialName}
              paint={paint}
            />
          </Stage>
          <Environment files="/hdr/potsdamer_platz_1k.hdr" environmentIntensity={0.9} />
        </Suspense>
        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom={allowZoom}
          enableDamping
          dampingFactor={0.08}
          autoRotate={rotating}
          autoRotateSpeed={0.9}
          minDistance={4.2}
          maxDistance={10}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.06}
          onStart={onStart}
          onEnd={onEnd}
        />
      </Canvas>
      <ProgressOverlay />
    </div>
  )
}

function ProgressOverlay() {
  const { progress, active } = useProgress()
  const done = !active && progress >= 100
  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className="pointer-events-none absolute inset-0 grid place-items-center"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
          role="progressbar"
          aria-label="Đang tải mô hình 3D"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <div className="w-56 text-center">
            <div className="h-[3px] overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <motion.div
                className="bg-brand h-full rounded-full"
                animate={{ width: `${progress}%` }}
                transition={{ ease: 'easeOut' }}
              />
            </div>
            <p className="mt-3 text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">
              Đang tải mô hình {Math.round(progress)}%
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
