import type { BatteryOption, CarType, PaintFinish, RegistrationType } from '@/types/api'

export const CAR_TYPE_LABEL: Record<CarType, string> = { SUV: 'SUV', Mini: 'Mini', MPV: 'MPV' }
export const FINISH_LABEL: Record<PaintFinish, string> = {
  Gloss: 'Sơn bóng',
  Metallic: 'Ánh kim',
  Matte: 'Sơn nhám',
}
export const BATTERY_LABEL: Record<BatteryOption, string> = { Rent: 'Thuê pin', Buy: 'Mua pin' }
export const REGISTRATION_LABEL: Record<RegistrationType, string> = {
  TestDrive: 'Lái thử',
  Deposit: 'Đặt cọc',
}
