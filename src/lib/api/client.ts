/**
 * Gọi API từ trình duyệt: cùng origin (`/api/v1/...`), cookie phiên tự gửi kèm, trình duyệt tự đặt
 * header Origin để qua được kiểm tra CSRF của API (SPEC §6.4).
 *
 *   const res = await api<LeadOut>("/leads", { method: "POST", json: values });
 *   if (!res.ok) setErrors(res.error.fields ?? {});
 */
import { buildPath, send, type ApiRequest, type ApiResult } from "./core";

export type { ApiErrorBody, ApiResult } from "./core";

export function api<T>(path: string, req: ApiRequest = {}): Promise<ApiResult<T>> {
  return send<T>(buildPath(path, req.query), req, { credentials: "same-origin" });
}
