import { cn } from '@/lib/utils'
import { MARK_PATHS, WORDMARK_PATHS } from './logo-paths'

interface LogoProps {
  className?: string
  variant?: 'horizontal' | 'mark' | 'stacked'
}

/** Logo VinFast vẽ bằng SVG nội tuyến, nhận màu theo currentColor */
export function Logo({ className, variant = 'horizontal' }: LogoProps) {
  if (variant === 'mark') {
    return (
      <svg viewBox="0 0 481.3 400" className={cn('fill-current', className)} role="img" aria-label="VinFast">
        {MARK_PATHS.map((d, i) => (
          <path key={i} d={d} fillRule="evenodd" />
        ))}
      </svg>
    )
  }
  if (variant === 'stacked') {
    return (
      <svg
        viewBox="0 0 481.3 481.5"
        className={cn('fill-current', className)}
        role="img"
        aria-label="VinFast"
      >
        {[...MARK_PATHS, ...WORDMARK_PATHS].map((d, i) => (
          <path key={i} d={d} fillRule="evenodd" />
        ))}
      </svg>
    )
  }
  // Ngang: biểu tượng V bên trái, chữ VINFAST bên phải
  return (
    <svg viewBox="0 0 1060 140" className={cn('fill-current', className)} role="img" aria-label="VinFast">
      <svg x="0" y="0" width="168" height="140" viewBox="0 0 481.3 400">
        {MARK_PATHS.map((d, i) => (
          <path key={i} d={d} fillRule="evenodd" />
        ))}
      </svg>
      <svg
        x="215"
        y="38"
        width="845"
        height="64"
        viewBox="0 427 481.3 54.6"
        preserveAspectRatio="xMinYMid meet"
      >
        {WORDMARK_PATHS.map((d, i) => (
          <path key={i} d={d} fillRule="evenodd" />
        ))}
      </svg>
    </svg>
  )
}
