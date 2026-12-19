const vnd = new Intl.NumberFormat('vi-VN')

/** 459000000 → "459.000.000 ₫" */
export function formatVnd(value: number): string {
  return `${vnd.format(Math.round(value))} ₫`
}

/** 459000000 → "459 triệu", 1019000000 → "1,019 tỷ" */
export function formatVndShort(value: number): string {
  if (value >= 1_000_000_000) {
    return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(value / 1_000_000_000)} tỷ`
  }
  return `${vnd.format(Math.round(value / 1_000_000))} triệu`
}

export function formatNumber(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: fractionDigits }).format(value)
}

export function formatDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso)
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d)
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))
}

/** Ngày theo giờ địa phương dạng yyyy-MM-dd */
export function toIsoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
