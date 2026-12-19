import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError } from '@/api/http'
import { useCar, useServerQuote } from '@/api/queries'
import { Seo } from '@/components/common/seo'
import { ColorSwatches } from '@/components/configurator/color-swatches'
import { OptionCard } from '@/components/configurator/option-card'
import { SummaryBar, SummaryPanel } from '@/components/configurator/summary-panel'
import { PageLoader } from '@/components/layout/page-loader'
import { ViewerShell } from '@/components/three/viewer-shell'
import { formatNumber, formatVnd } from '@/lib/format'
import { fadeUp, stagger } from '@/lib/motion'
import { estimateQuote } from '@/lib/pricing'
import type { BatteryOption } from '@/types/api'
import NotFoundPage from './not-found-page'

export default function ConfiguratorPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { data: car, isPending, error } = useCar(slug)

  // Lựa chọn nằm trên URL để có thể chia sẻ/tải lại mà không mất cấu hình
  const version = car?.versions.find((v) => v.id === Number(params.get('phien-ban'))) ?? car?.versions[0]
  const color = car?.colors.find((c) => c.id === Number(params.get('mau'))) ?? car?.colors[0]
  const battery: BatteryOption = params.get('pin') === 'Buy' ? 'Buy' : 'Rent'

  const update = (key: string, value: string) =>
    setParams(
      (p) => {
        p.set(key, value)
        return p
      },
      { replace: true, preventScrollReset: true },
    )

  const quote = useMemo(
    () => (car && version && color ? estimateQuote(car, version.id, color.id, battery) : null),
    [car, version, color, battery],
  )
  const quoteReq =
    car && version && color
      ? { slug: car.slug, versionId: version.id, colorId: color.id, batteryOption: battery }
      : null
  const server = useServerQuote(quoteReq)

  if (isPending) return <PageLoader />
  if (error instanceof ApiError && error.status === 404)
    return <NotFoundPage message="Không tìm thấy mẫu xe này." />
  if (error || !car || !version || !color || !quote) throw error ?? new Error('Không tải được dữ liệu xe')

  const goDeposit = () =>
    navigate(`/dang-ky?loai=dat-coc&xe=${car.slug}&phien-ban=${version.id}&mau=${color.id}&pin=${battery}`)

  const summaryProps = {
    quote,
    serverQuote: server.data,
    verifying: server.isFetching,
    serverError: server.isError,
    onDeposit: goDeposit,
  }

  return (
    <div className="pt-16 pb-28 md:pt-[72px] lg:pb-20">
      <Seo
        title={`Cấu hình ${car.name}`}
        description={`Chọn phiên bản, màu sơn và hình thức pin cho ${car.name}. Xem giá ngay lập tức.`}
        image={car.cardImage}
        path={`/xe/${car.slug}/cau-hinh`}
      />
      <div className="container-page pt-8">
        <Link
          to={`/xe/${car.slug}`}
          className="hover:text-ink inline-flex items-center gap-2 text-sm font-medium text-neutral-500 transition-colors dark:hover:text-white"
        >
          <ArrowLeft className="size-4" /> {car.name}
        </Link>
        <h1 className="text-display mt-3 text-4xl sm:text-5xl">
          Cấu hình {car.name.replace('VinFast ', '')}
        </h1>
      </div>

      <div className="container-page mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:h-[calc(100svh-8rem)]">
          <div className="from-mist dark:from-ink-card dark:to-ink-soft relative aspect-[4/3] rounded-[28px] bg-gradient-to-b to-neutral-100 sm:aspect-[16/10] lg:aspect-auto lg:h-full">
            <ViewerShell
              className="absolute inset-0 rounded-[28px]"
              modelUrl={car.modelUrl}
              bodyMaterialName={car.bodyMaterialName}
              accentMaterialName={car.accentMaterialName}
              paint={{ hex: color.hex, accentHex: color.accentHex, finish: color.finish }}
              posterUrl={car.cardImage}
              posterAlt={car.name}
            />
          </div>
        </div>

        <div>
          <motion.div className="space-y-12" variants={stagger(0.1)} initial="hidden" animate="show">
            <motion.section variants={fadeUp} aria-labelledby="opt-version">
              <h2 id="opt-version" className="mb-5 text-2xl font-semibold tracking-tight">
                1. Phiên bản
              </h2>
              <div
                role="radiogroup"
                aria-labelledby="opt-version"
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1"
              >
                {car.versions.map((v) => (
                  <OptionCard
                    key={v.id}
                    layoutGroup="version"
                    selected={v.id === version.id}
                    onSelect={() => update('phien-ban', String(v.id))}
                    title={v.name}
                    subtitle={`${formatNumber(v.rangeKm)} km · ${v.powerKw} kW · 0–100 km/h ${formatNumber(v.acceleration, 1)}s`}
                    aside={formatVnd(v.price)}
                  />
                ))}
              </div>
            </motion.section>

            <motion.section variants={fadeUp} aria-labelledby="opt-color">
              <h2 id="opt-color" className="mb-5 text-2xl font-semibold tracking-tight">
                2. Màu sơn
              </h2>
              <ColorSwatches
                colors={car.colors}
                value={color.id}
                onChange={(id) => update('mau', String(id))}
                size="lg"
                name="cfg-color"
              />
            </motion.section>

            <motion.section variants={fadeUp} aria-labelledby="opt-battery">
              <h2 id="opt-battery" className="mb-5 text-2xl font-semibold tracking-tight">
                3. Hình thức pin
              </h2>
              <div
                role="radiogroup"
                aria-labelledby="opt-battery"
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1"
              >
                <OptionCard
                  layoutGroup="battery"
                  selected={battery === 'Rent'}
                  onSelect={() => update('pin', 'Rent')}
                  title="Thuê pin"
                  subtitle={`Giá xe thấp hơn, trả ${formatVnd(version.batteryRentalMonthly)}/tháng`}
                  aside="+0 ₫"
                />
                <OptionCard
                  layoutGroup="battery"
                  selected={battery === 'Buy'}
                  onSelect={() => update('pin', 'Buy')}
                  title="Mua pin"
                  subtitle="Sở hữu trọn vẹn, không phí hằng tháng"
                  aside={`+${formatVnd(version.batteryPrice)}`}
                />
              </div>
            </motion.section>

            <motion.section variants={fadeUp} aria-labelledby="opt-features">
              <h2 id="opt-features" className="mb-5 text-2xl font-semibold tracking-tight">
                Trang bị nổi bật của bản {version.name}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {version.features.map((f) => (
                  <li key={f} className="bg-mist dark:bg-ink-card rounded-2xl px-5 py-4 text-[15px]">
                    {f}
                  </li>
                ))}
              </ul>
            </motion.section>
          </motion.div>
          <div className="mt-12 hidden lg:block">
            <SummaryPanel {...summaryProps} />
          </div>
        </div>
      </div>
      <SummaryBar {...summaryProps} />
    </div>
  )
}
