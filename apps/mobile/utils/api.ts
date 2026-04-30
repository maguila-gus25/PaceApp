import type { GpsPoint } from "../hooks/useGPS";
import { resolveApiBaseUrl } from "./apiBase";

export type SavedRun = {
  id: string;
  distanceMeters: number;
  durationSeconds: number;
  avgPaceSecPerKm: number;
  startedAt: string;
  finishedAt: string;
  pointsCount: number;
};

type SaveRunInput = {
  startedAt: Date;
  finishedAt: Date;
  durationSeconds: number;
  distanceMeters: number;
  routePolyline: GpsPoint[];
  accessToken: string;
};

export async function saveRun(input: SaveRunInput): Promise<SavedRun> {
  const baseUrl = resolveApiBaseUrl();

  if (!baseUrl) {
    throw new Error("Não foi possível resolver a URL da API. Defina EXPO_PUBLIC_API_URL.");
  }
  if (!input.accessToken) throw new Error("Sessão inválida. Faça login novamente.");

  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/runs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.accessToken}`,
    },
    body: JSON.stringify({
      startedAt: input.startedAt.toISOString(),
      finishedAt: input.finishedAt.toISOString(),
      durationSeconds: input.durationSeconds,
      distanceMeters: Math.round(input.distanceMeters),
      routePolyline: input.routePolyline,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Falha ao salvar corrida (status ${res.status})`);
  }

  return (await res.json()) as SavedRun;
}
