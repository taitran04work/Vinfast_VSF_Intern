"use client";

import { createContext, Suspense, use, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api/client";
import { AuthDialog, safeNext, type AuthMode } from "./auth-dialog";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  birthDate: string | null;
  address: string | null;
  role: "user" | "admin";
  newsletter: boolean;
};

type AuthState = {
  /** undefined: đang kiểm tra phiên · null: chưa đăng nhập */
  user: CurrentUser | null | undefined;
  setUser: (user: CurrentUser | null) => void;
  refresh: () => Promise<void>;
  /** Mở modal F-03. `next`: đường dẫn chuyển tới sau khi đăng nhập thành công. */
  openAuth: (mode?: AuthMode, next?: string) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error("useAuth phải nằm trong <AuthProvider>");
  return ctx;
}

/**
 * Trạng thái đăng nhập phía client. Kiểm tra phiên bằng GET /api/v1/me sau khi trang tải, để trang công
 * khai vẫn prerender tĩnh (không đọc cookie trên server). Trang tài khoản tự kiểm tra lại qua serverApi.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null | undefined>(undefined);
  const [dialog, setDialog] = useState<{ open: boolean; mode: AuthMode; next?: string }>({
    open: false,
    mode: "login",
  });

  const refresh = useCallback(async () => {
    const res = await api<CurrentUser>("/me");
    setUser(res.ok ? res.data : null);
  }, []);

  useEffect(() => {
    // Đồng bộ với hệ thống bên ngoài (phiên trên API); setState chạy sau khi fetch xong
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const openAuth = useCallback((mode: AuthMode = "login", next?: string) => {
    setDialog({ open: true, mode, next });
  }, []);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, setUser, refresh, openAuth, logout }),
    [user, refresh, openAuth, logout],
  );

  return (
    <AuthContext value={value}>
      {children}
      <AuthDialog
        open={dialog.open}
        mode={dialog.mode}
        next={dialog.next}
        onModeChange={(mode) => setDialog((d) => ({ ...d, mode }))}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        onAuthenticated={setUser}
      />
      {/* useSearchParams cần Suspense để phần còn lại của trang vẫn prerender được */}
      <Suspense fallback={null}>
        <LoginFromUrl onOpen={openAuth} />
      </Suspense>
    </AuthContext>
  );
}

/** proxy.ts chuyển trang cần đăng nhập về `?login=1&next=...`: mở modal ngay khi tới trang. */
function LoginFromUrl({ onOpen }: { onOpen: (mode: AuthMode, next?: string) => void }) {
  const params = useSearchParams();
  const login = params.get("login");
  const next = safeNext(params.get("next"));
  useEffect(() => {
    if (login === "1") onOpen("login", next);
  }, [login, next, onOpen]);
  return null;
}
