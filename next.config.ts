import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import createNextIntlPlugin from "next-intl/plugin";
import { allowIndexing } from "./src/lib/site";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
// Nội dung tĩnh (hậu mãi, pin & trạm sạc, giới thiệu, pháp lý) viết bằng MDX trong src/content.
// Turbopack chỉ nhận plugin dạng tên gói (chuỗi), xem docs/app/guides/mdx.md
const withMDX = createMDX({ options: { remarkPlugins: ["remark-gfm"] } });

const nextConfig: NextConfig = {
  // Gói tối thiểu cho Docker (.next/standalone), xem Dockerfile
  output: "standalone",
  poweredByHeader: false,
  // Trang nội dung đọc file .mdx bằng fs để dựng mục lục: đưa src/content vào gói standalone
  outputFileTracingIncludes: { "/[locale]/**": ["./src/content/**/*.mdx"] },
  async redirects() {
    // Site gốc gộp chính sách bảo vệ dữ liệu vào trang pháp lý; giữ route trong SPEC §2 #21
    return [
      {
        source: "/:locale(vi|en)/chinh-sach-bao-mat",
        destination: "/:locale/dieu-khoan#bao-ve-du-lieu",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    // Dev: chuyển /api/v1/* sang FastAPI (backend/) để trình duyệt gọi cùng origin, cookie hoạt động như
    // production. Production do Caddy chuyển /api/v1/* sang service api (SPEC §6.1, §6.3).
    if (process.env.NODE_ENV !== "development") return [];
    const api = process.env.API_INTERNAL_URL ?? "http://localhost:8000";
    return [{ source: "/api/v1/:path*", destination: `${api}/api/v1/:path*` }];
  },
  // Chặn index cả với file không phải HTML (ảnh, PDF...) bằng header, bổ sung cho meta robots
  async headers() {
    return allowIndexing
      ? []
      : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  images: {
    // Ảnh lấy tạm từ CDN của VinFast; T-11 sẽ tải về public/images rồi bỏ dòng này
    remotePatterns: [new URL("https://static-cms-prod.vinfastauto.com/**")],
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // 404 cho URL ngoài /vi, /en (root layout nằm dưới [locale]) — xem app/global-not-found.tsx
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(withMDX(nextConfig));
