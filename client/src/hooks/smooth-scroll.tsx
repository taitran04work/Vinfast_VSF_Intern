import Lenis from 'lenis'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

const LenisCtx = createContext<Lenis | null>(null)

/**
 * Cuộn mượt (quán tính) bằng Lenis. Tắt hoàn toàn khi người dùng bật prefers-reduced-motion.
 * Lenis cuộn chính window nên framer-motion useScroll vẫn hoạt động bình thường.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (media.matches) return

    const instance = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false })
    let raf = 0
    const loop = (time: number) => {
      instance.raf(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    // Đưa instance (tạo từ thư viện bên ngoài) vào context sau khi đã khởi tạo xong
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLenis(instance)
    return () => {
      cancelAnimationFrame(raf)
      instance.destroy()
      setLenis(null)
    }
  }, [])

  return <LenisCtx.Provider value={lenis}>{children}</LenisCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLenis() {
  return useContext(LenisCtx)
}
