/**
 * Phần dùng chung của client gọi API FastAPI (SPEC §6.3, §6.6). Không import trực tiếp: dùng
 * `@/lib/api/client` (trình duyệt) hoặc `@/lib/api/server` (Server Component).
 */

/** Lỗi theo định dạng SPEC §6.6. `fields`: tên trường camelCase -> mã lỗi, dịch qua messages/*.json. */
export type ApiErrorBody = {
  code: string;
  message: string;
  fields?: Record<string, string>;
};

export type ApiResult<T> =
  { ok: true; status: number; data: T } | { ok: false; status: number; error: ApiErrorBody };

export type ApiRequest = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Body JSON. Dùng `form` cho upload file. */
  json?: unknown;
  form?: FormData;
  query?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
};

export const API_PREFIX = "/api/v1";

export function buildPath(path: string, query?: ApiRequest["query"]): string {
  const url = `${API_PREFIX}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

const isErrorBody = (v: unknown): v is { error: ApiErrorBody } =>
  typeof v === "object" &&
  v !== null &&
  "error" in v &&
  typeof (v as { error: { code?: unknown } }).error?.code === "string";

export async function send<T>(
  url: string,
  req: ApiRequest,
  init: RequestInit,
): Promise<ApiResult<T>> {
  const headers = new Headers(init.headers);
  let body: BodyInit | undefined;
  if (req.form) {
    body = req.form; // trình duyệt / undici tự đặt Content-Type multipart kèm boundary
  } else if (req.json !== undefined) {
    body = JSON.stringify(req.json);
    headers.set("Content-Type", "application/json");
  }
  headers.set("Accept", "application/json");

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      method: req.method ?? "GET",
      headers,
      body,
      signal: req.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return {
      ok: false,
      status: 0,
      error: { code: "networkError", message: "Không kết nối được máy chủ" },
    };
  }

  const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.ok) return { ok: true, status: res.status, data: data as T };
  return {
    ok: false,
    status: res.status,
    error: isErrorBody(data) ? data.error : { code: "httpError", message: `HTTP ${res.status}` },
  };
}
