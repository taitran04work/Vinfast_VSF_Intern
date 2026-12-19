import { RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Logo } from './logo'

export function ErrorScreen({ onRetry }: { onRetry?: () => void }) {
  return (
    <section className="container-page grid min-h-[80vh] place-items-center py-32 text-center">
      <div className="max-w-lg">
        <Logo variant="mark" className="text-brand mx-auto h-12 w-auto" />
        <h1 className="text-display mt-10 text-4xl sm:text-5xl">Đã có lỗi xảy ra</h1>
        <p className="mt-5 text-lg text-neutral-600 dark:text-neutral-400">
          Trang gặp sự cố ngoài ý muốn. Bạn thử tải lại, hoặc quay về trang chủ nhé.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {onRetry && (
            <Button onClick={() => (onRetry(), window.location.reload())}>
              <RotateCcw /> Thử lại
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/">Về trang chủ</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
