"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { api, type ApiErrorBody } from "@/lib/api/client";

/**
 * GET dữ liệu của người đăng nhập từ API, sau khi phiên đã sẵn sàng. Trang tài khoản lấy dữ liệu ở client:
 * proxy.ts đã chặn khi thiếu cookie, API kiểm tra quyền thật; trang vẫn prerender tĩnh phần khung.
 */
export function useApiData<T>(path: string) {
  const { user } = useAuth();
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
    // Đồng bộ với API khi phiên sẵn sàng. Không tự mở modal khi user = null: lúc đăng xuất trang này còn
    // hiển thị một nhịp trước khi rời đi, modal sẽ bật lên ở trang chủ. Trang tự hiện nút đăng nhập.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (user) void load();
  }, [user, load]);

  const needsLogin = user === null;
  return { data, error, loading: !needsLogin && !data && !error, needsLogin, reload: load };
}
