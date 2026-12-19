import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

/** Số chuyển dần từ giá trị cũ sang giá trị mới (dùng cho tổng tiền) */
export function AnimatedNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    if (reduce) {
      from.current = value
      return
    }
    const c = animate(from.current, value, {
      duration: 0.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(v),
      onComplete: () => {
        from.current = value
      },
    })
    return () => {
      from.current = value
      c.stop()
    }
  }, [value, reduce])

  return <span className="tabular-nums">{format(reduce ? value : display)}</span>
}
