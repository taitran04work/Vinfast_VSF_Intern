// Khớp với docs/api-contract.md: đổi ở đây thì đổi cả phía server.

export type CarType = 'SUV' | 'Mini' | 'MPV'
export type PaintFinish = 'Gloss' | 'Metallic' | 'Matte'
export type BatteryOption = 'Rent' | 'Buy'
export type RegistrationType = 'TestDrive' | 'Deposit'
export type ImageKind = 'Exterior' | 'Interior' | 'Detail'

export interface CarSummary {
  id: number
  slug: string
  name: string
  type: CarType
  tagline: string
  priceFrom: number
  rangeKm: number
  seats: number
  heroImage: string
  cardImage: string
}

export interface CarVersion {
  id: number
  name: string
  price: number
  batteryPrice: number
  batteryRentalMonthly: number
  rangeKm: number
  powerKw: number
  torqueNm: number
  acceleration: number
  features: string[]
}

export interface CarColor {
  id: number
  name: string
  hex: string
  accentHex: string | null
  finish: PaintFinish
  surcharge: number
}

export interface CarSpec {
  group: string
  label: string
  value: string
}

export interface CarImage {
  url: string
  alt: string
  kind: ImageKind
}

export interface CarDetail extends CarSummary {
  description: string
  modelUrl: string
  bodyMaterialName: string
  accentMaterialName: string
  depositAmount: number
  versions: CarVersion[]
  colors: CarColor[]
  specs: CarSpec[]
  images: CarImage[]
}

export interface QuoteRequest {
  slug: string
  versionId: number
  colorId: number
  batteryOption: BatteryOption
}

export interface Quote {
  carName: string
  versionName: string
  colorName: string
  batteryOption: BatteryOption
  basePrice: number
  colorSurcharge: number
  batteryPrice: number
  total: number
  monthlyBatteryFee: number
  depositAmount: number
  currency: 'VND'
}

export interface CreateRegistrationRequest {
  type: RegistrationType
  fullName: string
  phone: string
  email: string
  province: string
  carSlug: string
  preferredDate: string
  note?: string | null
  versionId?: number | null
  colorId?: number | null
  batteryOption?: BatteryOption | null
  idempotencyKey: string
}

export interface RegistrationResult {
  code: string
  type: RegistrationType
  carName: string
  preferredDate: string
  quote: Quote | null
  createdAt: string
}

export interface RegistrationListItem {
  id: number
  code: string
  type: RegistrationType
  fullName: string
  phone: string
  email: string
  province: string
  carName: string
  versionName: string | null
  colorName: string | null
  batteryOption: BatteryOption | null
  total: number | null
  preferredDate: string
  note: string | null
  createdAt: string
}

export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  errors?: Record<string, string[]>
}
