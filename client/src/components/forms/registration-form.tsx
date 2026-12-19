import { zodResolver } from '@hookform/resolvers/zod'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { ApiError } from '@/api/http'
import { useCar, useCars, useCreateRegistration, useServerQuote } from '@/api/queries'
import { ColorSwatches } from '@/components/configurator/color-swatches'
import { OptionCard } from '@/components/configurator/option-card'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { formatVnd } from '@/lib/format'
import { PROVINCES } from '@/lib/provinces'
import { cn, newId } from '@/lib/utils'
import type {
  BatteryOption,
  CreateRegistrationRequest,
  RegistrationResult,
  RegistrationType,
} from '@/types/api'
import {
  dateBounds,
  registrationSchema,
  type RegistrationFormInput,
  type RegistrationFormValues,
} from './registration-schema'

export interface RegistrationDefaults {
  type: RegistrationType
  carSlug?: string
  versionId?: string
  colorId?: string
  batteryOption?: BatteryOption
}

interface Props {
  defaults: RegistrationDefaults
  onTypeChange?: (t: RegistrationType) => void
  onCarChange?: (slug: string) => void
  onSuccess: (r: RegistrationResult) => void
}

const FIELD_ORDER: (keyof RegistrationFormInput)[] = [
  'fullName',
  'phone',
  'email',
  'province',
  'carSlug',
  'preferredDate',
  'versionId',
  'colorId',
  'batteryOption',
  'note',
  'agree',
]

const EMPTY: RegistrationFormInput = {
  type: 'TestDrive',
  fullName: '',
  phone: '',
  email: '',
  province: '',
  carSlug: '',
  preferredDate: '',
  note: '',
  versionId: '',
  colorId: '',
  batteryOption: 'Rent',
  agree: false,
}

export function RegistrationForm({ defaults, onTypeChange, onCarChange, onSuccess }: Props) {
  // Mỗi lần mở form có một khoá riêng: bấm gửi nhiều lần / mạng chập chờn thì server vẫn chỉ tạo 1 bản ghi
  const [idempotencyKey, setIdempotencyKey] = useState(newId)
  const [formError, setFormError] = useState<string | null>(null)
  const { min, max } = useMemo(() => dateBounds(), [])

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    setFocus,
    reset,
    formState: { errors },
  } = useForm<RegistrationFormInput, unknown, RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    mode: 'onTouched',
    defaultValues: {
      ...EMPTY,
      type: defaults.type,
      carSlug: defaults.carSlug ?? '',
      versionId: defaults.versionId ?? '',
      colorId: defaults.colorId ?? '',
      batteryOption: defaults.batteryOption ?? 'Rent',
    },
  })

  const [type, carSlug, versionId, colorId, batteryOption] = useWatch({
    control,
    name: ['type', 'carSlug', 'versionId', 'colorId', 'batteryOption'],
  })
  const isDeposit = type === 'Deposit'

  const cars = useCars()
  const car = useCar(carSlug || undefined)

  // Đổi xe: đặt lại phiên bản/màu về lựa chọn đầu tiên của xe mới
  useEffect(() => {
    const c = car.data
    if (!c) return
    if (!c.versions.some((v) => String(v.id) === versionId))
      setValue('versionId', String(c.versions[0]?.id ?? ''))
    if (!c.colors.some((x) => String(x.id) === colorId)) setValue('colorId', String(c.colors[0]?.id ?? ''))
  }, [car.data, versionId, colorId, setValue])

  const quoteReq =
    isDeposit && car.data && versionId && colorId && batteryOption
      ? {
          slug: car.data.slug,
          versionId: Number(versionId),
          colorId: Number(colorId),
          batteryOption: batteryOption as BatteryOption,
        }
      : null
  const quote = useServerQuote(quoteReq)

  const mutation = useCreateRegistration()

  const onSubmit = (v: RegistrationFormValues) => {
    if (mutation.isPending) return
    setFormError(null)
    const body: CreateRegistrationRequest = {
      type: v.type,
      fullName: v.fullName,
      phone: v.phone,
      email: v.email,
      province: v.province,
      carSlug: v.carSlug,
      preferredDate: v.preferredDate,
      note: v.note?.trim() ? v.note.trim() : null,
      versionId: v.type === 'Deposit' ? Number(v.versionId) : null,
      colorId: v.type === 'Deposit' ? Number(v.colorId) : null,
      batteryOption: v.type === 'Deposit' && v.batteryOption ? v.batteryOption : null,
      idempotencyKey,
    }
    mutation.mutate(body, {
      onSuccess: (result) => {
        onSuccess(result)
        // Xoá thông tin cá nhân, giữ lựa chọn xe để đăng ký tiếp nếu cần
        reset({ ...EMPTY, type: v.type, carSlug: v.carSlug, versionId, colorId, batteryOption })
        setIdempotencyKey(newId())
      },
      onError: (err) => {
        if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
          let first: keyof RegistrationFormInput | undefined
          for (const name of FIELD_ORDER) {
            const msg = err.fieldErrors[name]?.[0]
            if (msg) {
              setError(name, { type: 'server', message: msg })
              first ??= name
            }
          }
          if (first) setFocus(first)
          else setFormError(err.message)
        } else {
          setFormError(err instanceof Error ? err.message : 'Gửi đăng ký thất bại, vui lòng thử lại.')
        }
      },
    })
  }

  const describedBy = (name: string) => (errors[name as keyof typeof errors] ? `${name}-error` : undefined)

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-10" aria-busy={mutation.isPending}>
      {/* Loại đăng ký */}
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <LayoutGroup id="reg-type">
            <div
              role="radiogroup"
              aria-label="Loại đăng ký"
              className="bg-mist dark:bg-ink-card grid grid-cols-2 rounded-full p-1.5"
            >
              {(
                [
                  ['TestDrive', 'Lái thử'],
                  ['Deposit', 'Đặt cọc'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={field.value === value}
                  onClick={() => {
                    field.onChange(value)
                    onTypeChange?.(value)
                  }}
                  className={cn(
                    'relative rounded-full py-3 text-[15px] font-semibold transition-colors',
                    field.value === value
                      ? 'dark:text-ink text-white'
                      : 'hover:text-ink text-neutral-500 dark:hover:text-white',
                  )}
                >
                  {field.value === value && (
                    <motion.span
                      layoutId="reg-type-pill"
                      className="bg-ink absolute inset-0 rounded-full dark:bg-white"
                      transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                    />
                  )}
                  <span className="relative">{label}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
        )}
      />

      <fieldset className="grid gap-6 sm:grid-cols-2">
        <legend className="mb-6 text-xl font-semibold tracking-tight">Thông tin liên hệ</legend>
        <Field
          id="fullName"
          label="Họ và tên"
          required
          error={errors.fullName?.message}
          className="sm:col-span-2"
        >
          <Input
            id="fullName"
            autoComplete="name"
            placeholder="Nguyễn Văn A"
            aria-invalid={!!errors.fullName}
            aria-describedby={describedBy('fullName')}
            {...register('fullName')}
          />
        </Field>
        <Field id="phone" label="Số điện thoại" required error={errors.phone?.message}>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0912 345 678"
            aria-invalid={!!errors.phone}
            aria-describedby={describedBy('phone')}
            {...register('phone')}
          />
        </Field>
        <Field id="email" label="Email" required error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="ban@email.com"
            aria-invalid={!!errors.email}
            aria-describedby={describedBy('email')}
            {...register('email')}
          />
        </Field>
        <Field id="province" label="Tỉnh/thành" required error={errors.province?.message}>
          <Select
            id="province"
            aria-invalid={!!errors.province}
            aria-describedby={describedBy('province')}
            {...register('province')}
          >
            <option value="" disabled>
              Chọn tỉnh/thành
            </option>
            {PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          id="preferredDate"
          label={isDeposit ? 'Ngày mong muốn nhận tư vấn' : 'Ngày lái thử mong muốn'}
          required
          error={errors.preferredDate?.message}
        >
          <Input
            id="preferredDate"
            type="date"
            min={min}
            max={max}
            aria-invalid={!!errors.preferredDate}
            aria-describedby={describedBy('preferredDate')}
            {...register('preferredDate')}
          />
        </Field>
      </fieldset>

      <fieldset className="grid gap-6">
        <legend className="mb-6 text-xl font-semibold tracking-tight">Mẫu xe</legend>
        <Field id="carSlug" label="Mẫu xe quan tâm" required error={errors.carSlug?.message}>
          <Select
            id="carSlug"
            aria-invalid={!!errors.carSlug}
            aria-describedby={describedBy('carSlug')}
            disabled={cars.isPending}
            {...register('carSlug', { onChange: (e) => onCarChange?.(e.target.value) })}
          >
            <option value="" disabled>
              {cars.isPending ? 'Đang tải danh sách xe…' : 'Chọn mẫu xe'}
            </option>
            {cars.data?.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name} · từ {formatVnd(c.priceFrom)}
              </option>
            ))}
          </Select>
        </Field>

        <AnimatePresence initial={false}>
          {isDeposit && car.data && (
            <motion.div
              key="deposit-options"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="grid gap-8 pt-2">
                <div>
                  <p
                    id="lbl-version"
                    className="mb-3 text-sm font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    Phiên bản
                  </p>
                  <div role="radiogroup" aria-labelledby="lbl-version" className="grid gap-3 sm:grid-cols-2">
                    {car.data.versions.map((v) => (
                      <OptionCard
                        key={v.id}
                        layoutGroup="reg-version"
                        selected={String(v.id) === versionId}
                        onSelect={() => setValue('versionId', String(v.id), { shouldValidate: true })}
                        title={v.name}
                        aside={formatVnd(v.price)}
                      />
                    ))}
                  </div>
                  {errors.versionId && (
                    <p className="mt-1.5 text-[13px] text-red-600">{errors.versionId.message}</p>
                  )}
                </div>
                <div>
                  <p className="mb-3 text-sm font-medium text-neutral-700 dark:text-neutral-300">Màu sơn</p>
                  <ColorSwatches
                    colors={car.data.colors}
                    value={colorId ? Number(colorId) : null}
                    onChange={(id) => setValue('colorId', String(id), { shouldValidate: true })}
                    name="reg-color"
                  />
                  {errors.colorId && (
                    <p className="mt-1.5 text-[13px] text-red-600">{errors.colorId.message}</p>
                  )}
                </div>
                <div>
                  <p
                    id="lbl-battery"
                    className="mb-3 text-sm font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    Hình thức pin
                  </p>
                  <div role="radiogroup" aria-labelledby="lbl-battery" className="grid gap-3 sm:grid-cols-2">
                    <OptionCard
                      layoutGroup="reg-battery"
                      selected={batteryOption === 'Rent'}
                      onSelect={() => setValue('batteryOption', 'Rent', { shouldValidate: true })}
                      title="Thuê pin"
                    />
                    <OptionCard
                      layoutGroup="reg-battery"
                      selected={batteryOption === 'Buy'}
                      onSelect={() => setValue('batteryOption', 'Buy', { shouldValidate: true })}
                      title="Mua pin"
                    />
                  </div>
                </div>
                <div className="bg-mist dark:bg-ink-card rounded-2xl p-5" aria-live="polite">
                  {quote.data ? (
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="text-sm text-neutral-500">Tổng giá xe (hệ thống tính)</p>
                        <p className="text-2xl font-semibold tabular-nums">{formatVnd(quote.data.total)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-neutral-500">Đặt cọc</p>
                        <p className="text-brand text-xl font-semibold tabular-nums">
                          {formatVnd(quote.data.depositAmount)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-500">
                      {quote.isError ? 'Chưa tính được giá cho cấu hình này.' : 'Đang tính giá…'}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Field id="note" label="Ghi chú" error={errors.note?.message} hint="Tối đa 500 ký tự">
          <Textarea
            id="note"
            placeholder="Thời gian thuận tiện để liên hệ, câu hỏi về xe…"
            aria-invalid={!!errors.note}
            aria-describedby={describedBy('note') ?? 'note-hint'}
            {...register('note')}
          />
        </Field>
      </fieldset>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-[15px] text-neutral-600 dark:text-neutral-400">
          <input
            type="checkbox"
            className="accent-brand mt-1 size-4 shrink-0"
            aria-invalid={!!errors.agree}
            aria-describedby={describedBy('agree')}
            {...register('agree')}
          />
          Tôi đồng ý để VinFast liên hệ tư vấn và xử lý thông tin theo chính sách bảo mật.
        </label>
        {errors.agree && (
          <p id="agree-error" role="alert" className="mt-1.5 text-[13px] font-medium text-red-600">
            {errors.agree.message}
          </p>
        )}
      </div>

      <AnimatePresence>
        {formError && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-start gap-3 rounded-2xl bg-red-50 p-4 text-[15px] text-red-700 dark:bg-red-500/10 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden /> {formError}
          </motion.p>
        )}
      </AnimatePresence>

      <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending ? (
          <>
            <Loader2 className="animate-spin" /> Đang gửi…
          </>
        ) : isDeposit ? (
          'Gửi yêu cầu đặt cọc'
        ) : (
          'Đăng ký lái thử'
        )}
      </Button>
    </form>
  )
}
