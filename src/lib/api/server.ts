/**
 * Gọi API từ Server Component / Route Handler, qua mạng nội bộ (`API_INTERNAL_URL`), chuyển tiếp cookie
 * của người dùng (SPEC §6.3).
 *
 * Đọc cookies() là dữ liệu theo request: chỉ gọi bên trong <Suspense>, không đặt trong "use cache"
 * (xem node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md).
 * Trang công khai không gọi hàm này (nó đọc cookie); danh mục lấy qua src/lib/catalog có cache.
 */
import "server-only";
import { cookies } from "next/headers";
import { buildPath, send, type ApiRequest, type ApiResult } from "./core";

export type { ApiErrorBody, ApiResult } from "./core";

const baseUrl = () => process.env.API_INTERNAL_URL ?? "http://localhost:8000";

export async function serverApi<T>(path: string, req: ApiRequest = {}): Promise<ApiResult<T>> {
  const headers = new Headers();
  const cookie = (await cookies()).toString();
  if (cookie) headers.set("Cookie", cookie);
  // Request ghi phải có Origin trùng SITE_URL của API (kiểm tra CSRF); gọi từ server thì tự đặt.
  if (req.method && req.method !== "GET" && process.env.NEXT_PUBLIC_SITE_URL) {
    headers.set("Origin", new URL(process.env.NEXT_PUBLIC_SITE_URL).origin);
  }
  return send<T>(`${baseUrl()}${buildPath(path, req.query)}`, req, { headers, cache: "no-store" });
}
