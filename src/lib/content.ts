import { readFile } from "node:fs/promises";
import path from "node:path";
import type { AppLocale } from "@/i18n/routing";
import { contentRegistry, type ContentCollection } from "./content-registry";
import { slugify } from "./slug";

export { isContentSlug, type ContentCollection } from "./content-registry";

export type ContentMeta = {
  title: string;
  description: string;
  /** Đoạn dẫn dưới tiêu đề */
  lead?: string;
  banner?: { src: string; alt: string };
  /** Nút dưới đoạn dẫn và dưới mục lục, vd. "Đặt lịch bảo dưỡng" */
  actions?: { label: string; href: string }[];
  /** article: banner + mục lục + khối hỗ trợ; legal: danh sách điều khoản thu gọn */
  layout?: "article" | "legal";
};

export type TocItem = { id: string; title: string };

export function contentParams(collection: ContentCollection) {
  return contentRegistry[collection].map((slug) => ({ slug }));
}

/**
 * Mục lục = các dòng "## ..." của file; id tạo giống h2 trong mdx-components.tsx.
 * "use cache": đọc file là I/O, Cache Components yêu cầu cache để trang vẫn prerender tĩnh.
 */
async function readToc(locale: AppLocale, collection: ContentCollection, slug: string) {
  "use cache";
  const source = await readFile(
    path.join(process.cwd(), "src/content", locale, collection, `${slug}.mdx`),
    "utf8",
  );
  return [...source.matchAll(/^## (.+)$/gm)].map((m): TocItem => ({
    id: slugify(m[1].trim()),
    title: m[1].trim(),
  }));
}

export async function loadContent(locale: AppLocale, collection: ContentCollection, slug: string) {
  if (!(contentRegistry[collection] as readonly string[]).includes(slug)) return null;
  const [mod, toc] = await Promise.all([
    import(`@/content/${locale}/${collection}/${slug}.mdx`) as Promise<{
      default: React.ComponentType;
      meta: ContentMeta;
    }>,
    readToc(locale, collection, slug),
  ]);
  return { Content: mod.default, meta: mod.meta, toc };
}
