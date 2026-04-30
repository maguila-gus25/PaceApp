/** Pace em segundos por km a partir de tempo total e distância em metros. */
export function paceSecPerKm(elapsedSeconds: number, distanceMeters: number): number | null {
  if (distanceMeters <= 0 || elapsedSeconds <= 0) {
    return null;
  }
  const km = distanceMeters / 1000;
  return elapsedSeconds / km;
}

/** Formato mm:ss por km (ex.: 5:42/km). */
export function formatPaceMinKm(secPerKm: number | null): string {
  if (secPerKm === null || !Number.isFinite(secPerKm) || secPerKm <= 0) {
    return "—";
  }
  const total = Math.round(secPerKm);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}/km`;
}

/** Timer HH:MM:SS */
export function formatElapsed(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  }
  return `${m}:${sec.toString().padStart(2, "0")}`;
}
