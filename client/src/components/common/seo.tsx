import { Helmet } from 'react-helmet-async'

interface SeoProps {
  title: string
  description: string
  image?: string
  path?: string
  noindex?: boolean
}

const SITE = import.meta.env.VITE_SITE_URL ?? (typeof window !== 'undefined' ? window.location.origin : '')

export function Seo({ title, description, image = '/images/home/slide-vf8.webp', path, noindex }: SeoProps) {
  const fullTitle = title.includes('VinFast') ? title : `${title} | VinFast`
  const url = path ? `${SITE}${path}` : undefined
  const img = image.startsWith('http') ? image : `${SITE}${image}`
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {url && <link rel="canonical" href={url} />}
      {noindex && <meta name="robots" content="noindex,nofollow" />}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="VinFast" />
      <meta property="og:locale" content="vi_VN" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={img} />
      {url && <meta property="og:url" content={url} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={img} />
    </Helmet>
  )
}
