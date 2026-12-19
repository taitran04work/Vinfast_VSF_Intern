import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gói tối thiểu cho Docker (.next/standalone), xem Dockerfile
  output: "standalone",
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
