import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CarGrid } from '@/components/car/car-grid'
import { SectionHeading } from '@/components/common/section-heading'
import { Button } from '@/components/ui/button'

export function ModelLineup() {
  return (
    <section id="dong-xe" className="container-page scroll-mt-24 pb-28 md:pb-40">
      <SectionHeading
        eyebrow="Dòng xe"
        title="Chọn chiếc VinFast của bạn"
        description="Từ mini eSUV linh hoạt cho phố thị tới SUV 7 chỗ đầu bảng: đều thuần điện, thông minh và an toàn."
        action={
          <Button asChild variant="outline">
            <Link to="/so-sanh">
              So sánh các mẫu xe <ArrowRight />
            </Link>
          </Button>
        }
        className="mb-12"
      />
      <CarGrid />
    </section>
  )
}
