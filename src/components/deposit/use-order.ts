"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { api, type ApiErrorBody } from "@/lib/api/client";
import type { OrderOut } from "./types";

/**
 * Đọc một đơn của người dùng hiện tại (GET /orders/{code}). Chờ phiên đăng nhập xong mới gọi;
 * chưa đăng nhập thì `needsLogin`. Trạng thái luôn lấy từ API, không tin tham số trên URL (SPEC §6.8).
 */
export function useOrder(code: string | null) {
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderOut>();
  const [error, setError] = useState<ApiErrorBody>();

  const load = useCallback(async () => {
    if (!code) return;
    const res = await api<OrderOut>(`/orders/${encodeURIComponent(code)}`);
    if (res.ok) {
      setOrder(res.data);
      setError(undefined);
    } else {
      setError(res.error);
    }
  }, [code]);

  useEffect(() => {
    // Đồng bộ với API khi phiên đăng nhập sẵn sàng; setState chạy sau khi fetch xong
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user) void load();
  }, [user, load]);

  return {
    order,
    setOrder,
    error,
    reload: load,
    loading: user === undefined || (!!user && !order && !error),
    needsLogin: user === null,
  };
}
