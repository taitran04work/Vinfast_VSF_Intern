/** "Phạm vi bảo hành" -> "pham-vi-bao-hanh": id cho tiêu đề và anchor trong trang nội dung */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
