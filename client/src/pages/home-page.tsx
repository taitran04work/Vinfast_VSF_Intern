import { Seo } from '@/components/common/seo'
import { HeroCarousel } from '@/components/home/hero-carousel'
import { HorizontalStory } from '@/components/home/horizontal-story'
import { IntroStatement } from '@/components/home/intro-statement'
import { MarqueeBand } from '@/components/home/marquee-band'
import { ModelLineup } from '@/components/home/model-lineup'
import { PromoBanner } from '@/components/home/promo-banner'
import { ServicesBento } from '@/components/home/services-bento'
import { Showcase3D } from '@/components/home/showcase-3d'
import { StatsBand } from '@/components/home/stats-band'
import { TestDriveCta } from '@/components/home/test-drive-cta'

export default function HomePage() {
  return (
    <>
      <Seo
        title="VinFast – Ô tô điện thông minh"
        description="Khám phá dải xe điện VinFast VF 3, VF 5, VF 6, VF 7, VF 8, VF 9, Limo Green. Xem 360°, cấu hình, tính giá và đăng ký lái thử."
        path="/"
      />
      <HeroCarousel />
      <IntroStatement />
      <ModelLineup />
      <HorizontalStory />
      <Showcase3D />
      <MarqueeBand />
      <StatsBand />
      <PromoBanner />
      <ServicesBento />
      <TestDriveCta />
    </>
  )
}
