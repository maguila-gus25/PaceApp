import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { resolveApiBaseUrl } from "../utils/apiBase";

type SessionData = {
  accessToken: string;
  refreshToken: string;
};

type AuthContextValue = {
  isReady: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  getValidAccessToken: () => Promise<string>;
};

const STORAGE_KEY = "paceapp.auth.session";
const AuthSessionContext = createContext<AuthContextValue | null>(null);

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionData | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as SessionData;
        if (parsed?.accessToken && parsed?.refreshToken) {
          setSession(parsed);
        }
      })
      .finally(() => {
        if (active) setIsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistSession = useCallback(async (next: SessionData | null) => {
    setSession(next);
    if (!next) {
      await AsyncStorage.removeItem(STORAGE_KEY);
      return;
    }
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const baseUrl = resolveApiBaseUrl();
      if (!baseUrl) throw new Error("Não foi possível resolver URL da API.");

      const res = await fetch(`${baseUrl.replace(/\/$/, "")}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Falha no login");
      }
      const data = (await res.json()) as { accessToken: string; refreshToken: string };
      await persistSession({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    await persistSession(null);
  }, [persistSession]);

  const refreshAccess = useCallback(async () => {
    if (!session?.refreshToken) throw new Error("Sessão expirada. Faça login novamente.");
    const baseUrl = resolveApiBaseUrl();
    if (!baseUrl) throw new Error("Não foi possível resolver URL da API.");

    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    if (!res.ok) {
      await persistSession(null);
      throw new Error("Sessão expirada. Faça login novamente.");
    }
    const data = (await res.json()) as { accessToken: string; refreshToken: string };
    const next = { accessToken: data.accessToken, refreshToken: data.refreshToken };
    await persistSession(next);
    return next.accessToken;
  }, [persistSession, session?.refreshToken]);

  const getValidAccessToken = useCallback(async () => {
    if (!session?.accessToken) throw new Error("Faça login para salvar corridas.");

    const baseUrl = resolveApiBaseUrl();
    if (!baseUrl) throw new Error("Não foi possível resolver URL da API.");
    const me = await fetch(`${baseUrl.replace(/\/$/, "")}/auth/me`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
    });
    if (me.ok) return session.accessToken;
    if (me.status === 401) return refreshAccess();
    throw new Error("Falha ao validar sessão.");
  }, [refreshAccess, session?.accessToken]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isReady,
      isAuthenticated: Boolean(session?.accessToken),
      login,
      logout,
      getValidAccessToken,
    }),
    [getValidAccessToken, isReady, login, logout, session?.accessToken]
  );

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession() {
  const ctx = useContext(AuthSessionContext);
  if (!ctx) throw new Error("useAuthSession must be used within AuthSessionProvider");
  return ctx;
}
