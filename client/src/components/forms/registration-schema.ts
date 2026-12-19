import { z } from 'zod'
import { toIsoDate } from '@/lib/format'
import { PROVINCES } from '@/lib/provinces'

export const PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)\d{8}$/
export const MAX_DAYS_AHEAD = 90

export function dateBounds(now = new Date()) {
  const max = new Date(now)
  max.setDate(max.getDate() + MAX_DAYS_AHEAD)
  return { min: toIsoDate(now), max: toIsoDate(max) }
}

const required = (msg: string) => z.string().trim().min(1, { message: msg })

export const registrationSchema = z
  .object({
    type: z.enum(['TestDrive', 'Deposit']),
    fullName: required('Vui lòng nhập họ và tên.')
      .min(2, { message: 'Họ tên phải có ít nhất 2 ký tự.' })
      .max(100, { message: 'Họ tên tối đa 100 ký tự.' }),
    phone: required('Vui lòng nhập số điện thoại.')
      .transform((v) => v.replace(/[\s.-]/g, ''))
      .refine((v) => PHONE_REGEX.test(v), { message: 'Số điện thoại không hợp lệ (vd: 0912345678).' }),
    email: required('Vui lòng nhập email.').email({ message: 'Email không hợp lệ.' }),
    province: required('Vui lòng chọn tỉnh/thành.').refine(
      (v) => (PROVINCES as readonly string[]).includes(v),
      {
        message: 'Tỉnh/thành không hợp lệ.',
      },
    ),
    carSlug: required('Vui lòng chọn mẫu xe.'),
    preferredDate: required('Vui lòng chọn ngày mong muốn.'),
    note: z.string().max(500, { message: 'Ghi chú tối đa 500 ký tự.' }).optional(),
    versionId: z.string().optional(),
    colorId: z.string().optional(),
    batteryOption: z.enum(['Rent', 'Buy', '']).optional(),
    agree: z.boolean().refine((v) => v, { message: 'Vui lòng đồng ý để chúng tôi liên hệ tư vấn.' }),
  })
  .superRefine((v, ctx) => {
    const { min, max } = dateBounds()
    if (v.preferredDate && (v.preferredDate < min || v.preferredDate > max)) {
      ctx.addIssue({
        code: 'custom',
        path: ['preferredDate'],
        message: `Ngày mong muốn phải trong khoảng hôm nay đến ${MAX_DAYS_AHEAD} ngày tới.`,
      })
    }
    if (v.type === 'Deposit') {
      if (!v.versionId)
        ctx.addIssue({ code: 'custom', path: ['versionId'], message: 'Vui lòng chọn phiên bản.' })
      if (!v.colorId) ctx.addIssue({ code: 'custom', path: ['colorId'], message: 'Vui lòng chọn màu sơn.' })
      if (!v.batteryOption)
        ctx.addIssue({ code: 'custom', path: ['batteryOption'], message: 'Vui lòng chọn hình thức pin.' })
    }
  })

export type RegistrationFormInput = z.input<typeof registrationSchema>
export type RegistrationFormValues = z.output<typeof registrationSchema>
