import { useQuery } from '@tanstack/react-query'
import { Seo } from '@/components/common/seo'
import { Skeleton } from '@/components/ui/skeleton'

interface Credit {
  title: string
  page: string
  author: string
  license: string
  licenseUrl: string
  used: string[]
}

export default function CreditsPage() {
  const { data, isPending } = useQuery({
    queryKey: ['credits'],
    queryFn: async () => (await fetch('/images/credits.json')).json() as Promise<Credit[]>,
    staleTime: Infinity,
  })

  return (
    <section className="container-page pt-28 pb-24">
      <Seo
        title="Nguồn hình ảnh"
        description="Ghi nhận tác giả và giấy phép của hình ảnh, mô hình 3D sử dụng trên website."
        path="/nguon-anh"
      />
      <h1 className="text-display text-4xl sm:text-5xl">Nguồn hình ảnh</h1>
      <div className="mt-6 max-w-3xl space-y-3 text-neutral-600 dark:text-neutral-400">
        <p>
          Ảnh xe thực tế được lấy từ Wikimedia Commons theo giấy phép Creative Commons. Ảnh đã được cắt/thu
          nhỏ; ảnh phái sinh của tác phẩm CC BY-SA được chia sẻ theo cùng giấy phép.
        </p>
        <p>
          Logo VinFast: “VinFast logo (simple variant).svg”, Wikimedia Commons (public domain). Mô hình 3D:
          “Car Concept” của Khronos Group, dựa trên mẫu CC0 của Unity Fan, giấy phép{' '}
          <a
            className="text-brand underline"
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY 4.0
          </a>
          . HDRI “Potsdamer Platz” từ Poly Haven (CC0).
        </p>
      </div>
      <ul className="mt-12 divide-y divide-neutral-200 dark:divide-white/10">
        {isPending
          ? Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="py-4">
                <Skeleton className="h-6 w-2/3" />
              </li>
            ))
          : data?.map((c) => (
              <li key={c.title} className="grid gap-1 py-4 md:grid-cols-[1fr_auto] md:gap-6">
                <div>
                  <a href={c.page} target="_blank" rel="noreferrer" className="hover:text-brand font-medium">
                    {c.title.replace(/^File:/, '')}
                  </a>
                  <p className="text-sm text-neutral-500">
                    {c.author || 'Không rõ tác giả'} ·{' '}
                    {c.licenseUrl ? (
                      <a href={c.licenseUrl} target="_blank" rel="noreferrer" className="underline">
                        {c.license}
                      </a>
                    ) : (
                      c.license
                    )}
                  </p>
                </div>
                <p className="text-xs text-neutral-500 md:text-right">{c.used.length} ảnh sử dụng</p>
              </li>
            ))}
      </ul>
    </section>
  )
}
