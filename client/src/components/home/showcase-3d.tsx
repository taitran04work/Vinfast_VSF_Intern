import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCar } from '@/api/queries'
import { Reveal } from '@/components/common/reveal'
import { ColorSwatches } from '@/components/configurator/color-swatches'
import { ViewerShell } from '@/components/three/viewer-shell'
import { Button } from '@/components/ui/button'
import { fadeUp, scaleIn } from '@/lib/motion'

const SLUG = 'vf-8'

/** Studio 3D trên trang chủ: xoay xe, đổi màu sơn theo bảng màu thật của VF 8 */
export function Showcase3D() {
  const { data: car } = useCar(SLUG)
  const [colorId, setColorId] = useState<number | null>(null)
  const color = car?.colors.find((c) => c.id === colorId) ?? car?.colors[0]

  return (
    <section className="from-mist dark:from-ink-soft dark:to-ink relative overflow-hidden bg-gradient-to-b to-white py-28 md:py-36">
      <div className="container-page grid items-center gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
        <div className="lg:order-1">
          <Reveal variants={fadeUp}>
            <p className="text-brand mb-4 text-sm font-semibold tracking-[0.18em] uppercase">Studio 360°</p>
            <h2 className="text-display text-4xl sm:text-5xl lg:text-6xl">Ngắm xe theo cách của bạn</h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-neutral-600 dark:text-neutral-400">
              Kéo để xoay 360°, chọn màu sơn và cảm nhận đường nét dưới ánh sáng thật. Màu chuyển mượt như
              đang đứng trong showroom.
            </p>
          </Reveal>
          {car && color && (
            <Reveal variants={fadeUp} delay={0.15} className="mt-10">
              <ColorSwatches
                colors={car.colors}
                value={color.id}
                onChange={setColorId}
                size="lg"
                name="home-color"
              />
            </Reveal>
          )}
          <Reveal variants={fadeUp} delay={0.25} className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="dark">
              <Link to={`/xe/${SLUG}`}>
                Khám phá VF 8 <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to={`/xe/${SLUG}/cau-hinh`}>Cấu hình & tính giá</Link>
            </Button>
          </Reveal>
        </div>

        <Reveal variants={scaleIn} className="lg:order-2">
          <div className="relative aspect-[4/3] rounded-[28px] sm:aspect-[16/10]">
            {car && color ? (
              <ViewerShell
                className="absolute inset-0 rounded-[28px]"
                modelUrl={car.modelUrl}
                bodyMaterialName={car.bodyMaterialName}
                accentMaterialName={car.accentMaterialName}
                paint={{ hex: color.hex, accentHex: color.accentHex, finish: color.finish }}
                posterUrl={car.cardImage}
                posterAlt={car.name}
                allowZoom={false}
              />
            ) : (
              <div className="absolute inset-0 animate-pulse rounded-[28px] bg-neutral-200/60 dark:bg-white/5" />
            )}
          </div>
          <p className="mt-4 text-center text-xs text-neutral-500">
            Mô hình 3D minh hoạ (CarConcept, CC BY 4.0)
          </p>
        </Reveal>
      </div>
    </section>
  )
}
