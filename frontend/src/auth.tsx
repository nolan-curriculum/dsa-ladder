import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, get, getToken, post, setToken, type AuthUser } from "./lib/api";

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}
const C = createContext<AuthCtx>(null as never);
export const useAuth = () => useContext(C);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(() => !!getToken());
  useEffect(() => {
    if (!getToken()) return;
    get<{ user: AuthUser }>("/api/me").then((r) => setUser(r.user)).catch(() => setToken(null)).finally(() => setLoading(false));
  }, []);
  const login = useCallback(async (email: string, password: string) => {
    const r = await api<{ token: string; user: AuthUser }>("POST", "/api/login", { email, password });
    setToken(r.token); setUser(r.user); return r.user;
  }, []);
  const logout = useCallback(async () => {
    try { await post("/api/logout"); } catch { /* already gone */ }
    setToken(null); setUser(null);
  }, []);
  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
