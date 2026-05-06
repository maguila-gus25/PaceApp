import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { mergeApiHeaders, resolveApiBaseUrl } from "../utils/apiBase";

type SessionData = {
  accessToken: string;
  refreshToken: string;
};

type AuthContextValue = {
  isReady: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  getValidAccessToken: () => Promise<string>;
};

const STORAGE_KEY = "paceapp.auth.session";
const AuthSessionContext = createContext<AuthContextValue | null>(null);
const REQUEST_TIMEOUT_MS = 10000;

async function fetchWithTimeout(input: string, init: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Tempo esgotado ao conectar na API. Verifique EXPO_PUBLIC_API_URL.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionData | null>(null);
  const sessionRef = useRef<SessionData | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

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

      const res = await fetchWithTimeout(`${baseUrl.replace(/\/$/, "")}/auth/login`, {
        method: "POST",
        headers: mergeApiHeaders({ "Content-Type": "application/json" }),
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

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const baseUrl = resolveApiBaseUrl();
      if (!baseUrl) throw new Error("Não foi possível resolver URL da API.");

      const res = await fetchWithTimeout(`${baseUrl.replace(/\/$/, "")}/auth/register`, {
        method: "POST",
        headers: mergeApiHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ name, email, password }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Falha no cadastro");
      }
      const data = (await res.json()) as { accessToken: string; refreshToken: string };
      await persistSession({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    await persistSession(null);
  }, [persistSession]);

  const refreshAccess = useCallback(
    async (refreshToken: string) => {
    const baseUrl = resolveApiBaseUrl();
    if (!baseUrl) throw new Error("Não foi possível resolver URL da API.");

    const res = await fetchWithTimeout(`${baseUrl.replace(/\/$/, "")}/auth/refresh`, {
      method: "POST",
      headers: mergeApiHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      await persistSession(null);
      throw new Error("Sessão expirada. Faça login novamente.");
    }
    const data = (await res.json()) as { accessToken: string; refreshToken: string };
    const next = { accessToken: data.accessToken, refreshToken: data.refreshToken };
    await persistSession(next);
    return next.accessToken;
    },
    [persistSession]
  );

  const getValidAccessToken = useCallback(async () => {
    const currentSession = sessionRef.current;
    if (!currentSession?.accessToken) throw new Error("Faça login para salvar corridas.");

    const baseUrl = resolveApiBaseUrl();
    if (!baseUrl) throw new Error("Não foi possível resolver URL da API.");
    const me = await fetchWithTimeout(`${baseUrl.replace(/\/$/, "")}/auth/me`, {
      headers: mergeApiHeaders({ Authorization: `Bearer ${currentSession.accessToken}` }),
    });
    if (me.ok) return currentSession.accessToken;
    if (me.status === 401) {
      if (!currentSession.refreshToken) {
        await persistSession(null);
        throw new Error("Sessão expirada. Faça login novamente.");
      }
      return refreshAccess(currentSession.refreshToken);
    }
    throw new Error("Falha ao validar sessão.");
  }, [persistSession, refreshAccess]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isReady,
      isAuthenticated: Boolean(session?.accessToken),
      login,
      register,
      logout,
      getValidAccessToken,
    }),
    [getValidAccessToken, isReady, login, logout, register, session?.accessToken]
  );

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession() {
  const ctx = useContext(AuthSessionContext);
  if (!ctx) throw new Error("useAuthSession must be used within AuthSessionProvider");
  return ctx;
}
