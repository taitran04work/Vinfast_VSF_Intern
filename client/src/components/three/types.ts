import type { PaintFinish } from '@/types/api'

export interface PaintSelection {
  hex: string
  accentHex: string | null
  finish: PaintFinish
}

export interface CarViewerProps {
  modelUrl: string
  bodyMaterialName: string
  accentMaterialName: string
  paint: PaintSelection
  /** Ảnh hiển thị khi WebGL không khả dụng hoặc model lỗi */
  posterUrl: string
  posterAlt: string
  className?: string
  autoRotate?: boolean
  /** Cho phép lăn chuột để zoom. Tắt ở các khối giữa trang để không "bắt" thao tác cuộn trang */
  allowZoom?: boolean
}

export const DRACO_PATH = '/draco/'
