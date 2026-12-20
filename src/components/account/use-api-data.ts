"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { api, type ApiErrorBody } from "@/lib/api/client";

/**
 * GET dữ liệu của người đăng nhập từ API, sau khi phiên đã sẵn sàng. Trang tài khoản lấy dữ liệu ở client:
 * proxy.ts đã chặn khi thiếu cookie, API kiểm tra quyền thật; trang vẫn prerender tĩnh phần khung.
 */
export function useApiData<T>(path: string) {
  const { user, openAuth } = useAuth();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<ApiErrorBody>();

  const load = useCallback(async () => {
    const res = await api<T>(path);
    if (res.ok) {
      setData(res.data);
      setError(undefined);
    } else {
      setError(res.error);
    }
  }, [path]);

  useEffect(() => {
    // Đồng bộ với API khi phiên sẵn sàng; phiên hết hạn (cookie còn nhưng không hợp lệ) thì mở đăng nhập
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user) void load();
    else if (user === null) openAuth("login");
  }, [user, load, openAuth]);

  return { data, error, loading: !data && !error, reload: load };
}
