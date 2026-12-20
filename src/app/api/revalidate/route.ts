import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { CATALOG_TAG } from "@/lib/catalog";

/**
 * Làm mới danh mục sau khi admin lưu (F-50). Trang admin gọi `POST /api/revalidate` ngay sau khi API ghi DB.
 *
 * Quyền kiểm tra ở API: chuyển cookie phiên sang `GET /api/v1/me`, chỉ role admin mới được làm mới. Request phải
 * đến từ chính site (Origin trùng host) để trang khác không gọi được bằng cookie của admin.
 * `expire: 0`: lần xem tiếp theo chờ lấy dữ liệu mới thay vì thấy bản cũ (giá vừa sửa hiện ngay).
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) {
    return Response.json({ error: { code: "forbidden", message: "Sai Origin" } }, { status: 403 });
  }

  const api = process.env.API_INTERNAL_URL ?? "http://localhost:8000";
  const me = await fetch(`${api}/api/v1/me`, {
    headers: { Cookie: request.headers.get("cookie") ?? "", Accept: "application/json" },
    cache: "no-store",
  }).catch(() => null);
  const user = me?.ok ? ((await me.json()) as { role?: string }) : null;
  if (user?.role !== "admin") {
    return Response.json(
      { error: { code: "forbidden", message: "Không có quyền" } },
      { status: me?.status === 401 ? 401 : 403 },
    );
  }

  revalidateTag(CATALOG_TAG, { expire: 0 });
  return Response.json({ revalidated: true });
}
