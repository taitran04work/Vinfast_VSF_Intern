export interface NavItem {
  label: string
  to: string
}

export const MAIN_NAV: NavItem[] = [
  { label: 'Ô tô', to: '/o-to' },
  { label: 'Lái thử', to: '/dang-ky?loai=lai-thu' },
  { label: 'Showroom', to: '/showroom' },
  { label: 'So sánh', to: '/so-sanh' },
]
