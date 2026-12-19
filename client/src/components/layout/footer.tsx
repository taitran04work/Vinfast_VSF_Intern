import { Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LINEUP } from '@/data/lineup'
import { Logo } from './logo'

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z" />
    </svg>
  )
}

function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.7 19 12 19 12 19s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z" />
    </svg>
  )
}

const COLUMNS = [
  {
    title: 'Ô tô điện',
    links: LINEUP.map((c) => ({ label: `VinFast ${c.name}`, to: `/xe/${c.slug}` })),
  },
  {
    title: 'Mua xe',
    links: [
      { label: 'Đăng ký lái thử', to: '/dang-ky?loai=lai-thu' },
      { label: 'Đặt cọc', to: '/dang-ky?loai=dat-coc' },
      { label: 'Cấu hình & tính giá', to: '/xe/vf-8/cau-hinh' },
      { label: 'So sánh xe', to: '/so-sanh' },
    ],
  },
  {
    title: 'Dịch vụ',
    links: [
      { label: 'Hệ thống showroom', to: '/showroom' },
      { label: 'Trạm sạc V-Green', to: '/#dich-vu' },
      { label: 'Bảo hành & cứu hộ', to: '/#dich-vu' },
      { label: 'Nguồn hình ảnh', to: '/nguon-anh' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="bg-ink text-neutral-400">
      <div className="container-page pt-20 pb-10">
        <div className="grid gap-14 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Logo variant="stacked" className="h-20 w-auto text-white" />
            <p className="mt-8 max-w-sm text-[15px] leading-relaxed">
              Ô tô điện thông minh cho mọi hành trình. Vì một tương lai xanh.
            </p>
            <ul className="mt-8 space-y-3 text-[15px]">
              <li className="flex items-center gap-3">
                <Phone className="text-brand-400 size-4" aria-hidden />
                <a href="tel:1900232389" className="transition-colors hover:text-white">
                  Hotline 1900 23 23 89
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="text-brand-400 size-4" aria-hidden />
                <a href="mailto:support.vn@vinfastauto.com" className="transition-colors hover:text-white">
                  support.vn@vinfastauto.com
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="text-brand-400 mt-1 size-4 shrink-0" aria-hidden />
                <span>Khu kinh tế Đình Vũ – Cát Hải, Hải Phòng</span>
              </li>
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="mb-5 text-sm font-semibold tracking-[0.14em] text-white uppercase">
                  {col.title}
                </h2>
                <ul className="space-y-3 text-[15px]">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link to={l.to} className="transition-colors duration-200 hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-20 flex flex-col gap-6 border-t border-white/10 pt-8 text-sm md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <p>© {new Date().getFullYear()} VinFast. Giá và thông số mang tính tham khảo.</p>
            <p className="text-neutral-500">
              Dự án học tập – không phải website chính thức. Một số hình ảnh từ Wikimedia Commons, xem{' '}
              <Link to="/nguon-anh" className="underline underline-offset-4 hover:text-white">
                nguồn ảnh
              </Link>
              .
            </p>
          </div>
          <div className="flex gap-2">
            {[
              {
                icon: FacebookIcon,
                label: 'Facebook VinFast',
                href: 'https://www.facebook.com/VinFastAuto.Official',
              },
              { icon: YoutubeIcon, label: 'YouTube VinFast', href: 'https://www.youtube.com/@VinFastAuto' },
            ].map(({ icon: Icon, label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={label}
                className="grid size-10 place-items-center rounded-full border border-white/15 transition-colors hover:border-white hover:text-white"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
