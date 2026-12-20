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
  // Banner trang chủ dùng quality 80 (ảnh lớn có chữ), còn lại mặc định 75
  images: { qualities: [75, 80] },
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
  async headers() {
    // Model 3D và bộ giải nén Draco nặng, ít đổi: cho trình duyệt giữ 7 ngày (tên file không có hash
    // nên không để immutable; đổi model thì dùng lại sau tối đa 7 ngày hoặc đổi tên file)
    const longCache = [
      { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
    ];
    const assets = [
      { source: "/models/:path*", headers: longCache },
      { source: "/draco/:path*", headers: longCache },
    ];
    // Chặn index cả với file không phải HTML (ảnh, PDF...) bằng header, bổ sung cho meta robots
    return allowIndexing
      ? assets
      : [
          ...assets,
          { source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
        ];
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
