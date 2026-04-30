import { createContext, useContext, type ReactNode } from "react";
import { useGPS } from "../hooks/useGPS";
import { useRunTimer } from "../hooks/useRunTimer";

export type GpsTrackingApi = ReturnType<typeof useGPS>;

const GpsTrackingContext = createContext<GpsTrackingApi | null>(null);

/**
 * Mantém uma única sessão de GPS (e o timer da corrida ligado ao Zustand) montada
 * enquanto a app está aberta — não desmonta ao trocar de aba/écran.
 */
export function ActiveRunSessionProvider({ children }: { children: ReactNode }) {
  const gps = useGPS();
  useRunTimer();

  return <GpsTrackingContext.Provider value={gps}>{children}</GpsTrackingContext.Provider>;
}

export function useGpsTracking(): GpsTrackingApi {
  const value = useContext(GpsTrackingContext);
  if (!value) {
    throw new Error("useGpsTracking must be used within ActiveRunSessionProvider");
  }
  return value;
}
