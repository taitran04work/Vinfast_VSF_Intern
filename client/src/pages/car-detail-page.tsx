import { ArrowRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '@/api/http'
import { useCar } from '@/api/queries'
import { CarHero } from '@/components/car/car-hero'
import { Gallery } from '@/components/car/gallery'
import { SectionNav } from '@/components/car/section-nav'
import { SpecsGrid } from '@/components/car/specs-grid'
import { Versions } from '@/components/car/versions'
import { Reveal } from '@/components/common/reveal'
import { SectionHeading } from '@/components/common/section-heading'
import { Seo } from '@/components/common/seo'
import { ColorSwatches } from '@/components/configurator/color-swatches'
import { PageLoader } from '@/components/layout/page-loader'
import { ViewerShell } from '@/components/three/viewer-shell'
import { Button } from '@/components/ui/button'
import { fadeUp, scaleIn } from '@/lib/motion'
import NotFoundPage from './not-found-page'

const SECTIONS = [
  { id: 'tong-quan', label: 'Tổng quan' },
  { id: 'xem-360', label: 'Xem 360°' },
  { id: 'phien-ban', label: 'Phiên bản' },
  { id: 'thong-so', label: 'Thông số' },
  { id: 'hinh-anh', label: 'Hình ảnh' },
]

export default function CarDetailPage() {
  const { slug } = useParams()
  const { data: car, isPending, error } = useCar(slug)
  const [colorId, setColorId] = useState<number | null>(null)
  const color = useMemo(() => car?.colors.find((c) => c.id === colorId) ?? car?.colors[0], [car, colorId])

  if (isPending) return <PageLoader />
  if (error instanceof ApiError && error.status === 404)
    return <NotFoundPage message="Không tìm thấy mẫu xe này." />
  if (error || !car) throw error ?? new Error('Không tải được dữ liệu xe')

  return (
    <>
      <Seo
        title={`${car.name} – ${car.tagline}`}
        description={car.description}
        image={car.heroImage}
        path={`/xe/${car.slug}`}
      />
      <CarHero car={car} />
      <SectionNav links={SECTIONS} carName={car.name} slug={car.slug} />

      <section id="tong-quan" className="container-page scroll-mt-32 py-24 md:py-36">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <Reveal variants={fadeUp}>
            <p className="text-brand text-sm font-semibold tracking-[0.18em] uppercase">Tổng quan</p>
            <h2 className="text-display mt-4 text-4xl sm:text-5xl">{car.tagline}</h2>
          </Reveal>
          <Reveal variants={fadeUp} delay={0.1}>
            <p className="text-lg leading-relaxed text-pretty text-neutral-600 sm:text-xl dark:text-neutral-400">
              {car.description}
            </p>
          </Reveal>
        </div>
        {car.images[0] && (
          <Reveal variants={scaleIn} className="mt-16 overflow-hidden rounded-[28px]">
            <img
              src={car.images[0].url}
              alt={car.images[0].alt}
              loading="lazy"
              decoding="async"
              className="aspect-[16/9] w-full object-cover"
            />
          </Reveal>
        )}
      </section>

      <section id="xem-360" className="bg-mist dark:bg-ink-soft scroll-mt-32 py-24 md:py-32">
        <div className="container-page">
          <SectionHeading
            eyebrow="Xem 360°"
            title="Khám phá từ mọi góc nhìn"
            description="Kéo để xoay, cuộn hoặc chụm hai ngón để phóng to. Chọn màu để xem xe dưới ánh sáng thật."
            className="mb-10"
          />
          <Reveal variants={scaleIn}>
            <div className="dark:from-ink-card dark:to-ink relative aspect-[4/3] rounded-[28px] bg-gradient-to-b from-white to-neutral-100 sm:aspect-[16/9]">
              {color && (
                <ViewerShell
                  className="absolute inset-0 rounded-[28px]"
                  modelUrl={car.modelUrl}
                  bodyMaterialName={car.bodyMaterialName}
                  accentMaterialName={car.accentMaterialName}
                  paint={{ hex: color.hex, accentHex: color.accentHex, finish: color.finish }}
                  posterUrl={car.cardImage}
                  posterAlt={car.name}
                />
              )}
            </div>
          </Reveal>
          <div className="mt-8 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            {color && (
              <ColorSwatches
                colors={car.colors}
                value={color.id}
                onChange={setColorId}
                size="lg"
                name="detail-color"
              />
            )}
            <p className="text-xs text-neutral-500">Mô hình 3D minh hoạ, màu sơn theo bảng màu {car.name}.</p>
          </div>
        </div>
      </section>

      <section id="phien-ban" className="container-page scroll-mt-32 py-24 md:py-36">
        <SectionHeading eyebrow="Phiên bản" title="Chọn phiên bản phù hợp" className="mb-12" />
        <Versions car={car} />
      </section>

      <section id="thong-so" className="container-page scroll-mt-32 pb-24 md:pb-36">
        <SectionHeading eyebrow="Thông số kỹ thuật" title="Chi tiết từng con số" className="mb-12" />
        <SpecsGrid specs={car.specs} />
      </section>

      <section id="hinh-anh" className="container-page scroll-mt-32 pb-24 md:pb-36">
        <SectionHeading eyebrow="Thư viện" title="Hình ảnh thực tế" className="mb-12" />
        <Gallery images={car.images} carName={car.name} />
      </section>

      <section className="container-page pb-28">
        <Reveal
          variants={scaleIn}
          className="bg-brand flex flex-col items-start justify-between gap-8 rounded-[32px] px-8 py-14 text-white md:flex-row md:items-center md:px-14"
        >
          <div>
            <h2 className="text-display text-3xl sm:text-5xl">
              Sẵn sàng sở hữu {car.name.replace('VinFast ', '')}?
            </h2>
            <p className="mt-4 text-lg text-white/80">
              Đặt cọc chỉ từ {new Intl.NumberFormat('vi-VN').format(car.depositAmount)} ₫, hoàn lại nếu thay
              đổi ý định.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="light">
              <Link to={`/xe/${car.slug}/cau-hinh`}>
                Cấu hình & tính giá <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="glass">
              <Link to={`/dang-ky?loai=lai-thu&xe=${car.slug}`}>Đăng ký lái thử</Link>
            </Button>
          </div>
        </Reveal>
      </section>
    </>
  )
}
