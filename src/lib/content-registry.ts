/**
 * Danh sách trang nội dung (SPEC F-28). Thêm trang = thêm slug ở đây + file
 * src/content/{vi,en}/<nhóm>/<slug>.mdx (export const meta). Slug ngoài danh sách -> 404
 * (proxy.ts chặn trước khi stream để trả đúng mã 404).
 * File này không dùng fs để proxy import được.
 */
export const contentRegistry = {
  "hau-mai": ["chinh-sach-bao-hanh-oto", "dich-vu-bao-duong-oto"],
  "pin-tram-sac": ["tram-sac-oto-dien", "thue-pin-o-to-dien"],
  trang: ["gioi-thieu", "dieu-khoan"],
} as const;

export type ContentCollection = keyof typeof contentRegistry;

export function isContentSlug(collection: string, slug: string) {
  return (
    collection in contentRegistry &&
    (contentRegistry[collection as ContentCollection] as readonly string[]).includes(slug)
  );
}
