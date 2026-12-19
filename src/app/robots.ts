import type { MetadataRoute } from "next";
import { allowIndexing } from "@/lib/site";

// /robots.txt: chặn toàn bộ khi chưa cho phép index (SPEC NF-07)
export default function robots(): MetadataRoute.Robots {
  return allowIndexing
    ? { rules: { userAgent: "*", allow: "/" } }
    : { rules: { userAgent: "*", disallow: "/" } };
}
