import axios, { type AxiosError } from 'axios'
import type { ProblemDetails } from '@/types/api'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '',
  timeout: 15_000,
  headers: { Accept: 'application/json' },
})

/** Lỗi đã chuẩn hoá từ ProblemDetails của server */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string[]>

  constructor(message: string, status: number, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

function toCamel(key: string): string {
  return key.length > 0 ? key[0]!.toLowerCase() + key.slice(1) : key
}

http.interceptors.response.use(
  (res) => res,
  (error: AxiosError<ProblemDetails>) => {
    if (!error.response) {
      return Promise.reject(new ApiError('Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.', 0))
    }
    const { status, data } = error.response
    const fieldErrors: Record<string, string[]> = {}
    for (const [k, v] of Object.entries(data?.errors ?? {})) fieldErrors[toCamel(k)] = v
    const fallback =
      status === 429
        ? 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.'
        : status >= 500
          ? 'Hệ thống đang bận, vui lòng thử lại sau.'
          : 'Yêu cầu không hợp lệ.'
    return Promise.reject(new ApiError(data?.detail ?? data?.title ?? fallback, status, fieldErrors))
  },
)
