/**
 * Danh sách trang nội dung (SPEC F-28). Thêm trang = thêm slug ở đây + file
 * src/content/{vi,en}/<nhóm>/<slug>.mdx (export const meta). Slug ngoài danh sách -> 404
 * (proxy.ts chặn trước khi stream để trả đúng mã 404).
 * File này không dùng fs để proxy import được.
 */
export const contentRegistry = {
  "hau-mai": [
    "chinh-sach-bao-hanh-oto",
    "dich-vu-bao-duong-oto",
    "dich-vu-sua-chua-oto",
    "thong-tin-cuu-ho-oto",
    "chinh-sach-bao-hanh-xe-may",
    "dich-vu-bao-duong-xe-may",
    "dich-vu-sua-chua-xe-may",
    "chinh-sach-bao-hanh-ebus",
    "dich-vu-bao-duong-ebus",
    "dich-vu-sua-chua-ebus",
    "thong-tin-cuu-ho-ebus",
    "tai-lieu-o-to",
    "cau-hoi-thuong-gap",
  ],
  "pin-tram-sac": [
    "tram-sac-oto-dien",
    "thue-pin-o-to-dien",
    "tram-sac-xe-may-dien",
    "tu-doi-pin-xe-may-dien",
    "thue-pin-xe-may-dien",
    "luu-tru-nang-luong",
  ],
  trang: ["gioi-thieu", "dieu-khoan"],
} as const;

export type ContentCollection = keyof typeof contentRegistry;

export function isContentSlug(collection: string, slug: string) {
  return (
    collection in contentRegistry &&
    (contentRegistry[collection as ContentCollection] as readonly string[]).includes(slug)
  );
}
