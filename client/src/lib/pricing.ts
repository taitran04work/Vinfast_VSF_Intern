import type { BatteryOption, CarDetail, Quote } from '@/types/api'

/**
 * Tính giá ngay trên client để hiển thị tức thì. Khi đặt cọc, server luôn tính lại
 * bằng cùng công thức (POST /api/quotes, /api/registrations): không gửi giá lên server.
 */
export function estimateQuote(
  car: CarDetail,
  versionId: number,
  colorId: number,
  batteryOption: BatteryOption,
): Quote | null {
  const version = car.versions.find((v) => v.id === versionId)
  const color = car.colors.find((c) => c.id === colorId)
  if (!version || !color) return null

  const batteryPrice = batteryOption === 'Buy' ? version.batteryPrice : 0
  return {
    carName: car.name,
    versionName: version.name,
    colorName: color.name,
    batteryOption,
    basePrice: version.price,
    colorSurcharge: color.surcharge,
    batteryPrice,
    total: version.price + color.surcharge + batteryPrice,
    monthlyBatteryFee: batteryOption === 'Rent' ? version.batteryRentalMonthly : 0,
    depositAmount: car.depositAmount,
    currency: 'VND',
  }
}
