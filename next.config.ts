import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { allowIndexing } from "./src/lib/site";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Gói tối thiểu cho Docker (.next/standalone), xem Dockerfile
  output: "standalone",
  poweredByHeader: false,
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

export default withNextIntl(nextConfig);
