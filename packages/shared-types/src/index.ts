export type Coordinates = {
  lat: number;
  lng: number;
  timestamp: number;
};

export type RunSummary = {
  id: string;
  distanceMeters: number;
  durationSeconds: number;
  avgPaceSecPerKm: number;
  startedAt: string;
  finishedAt: string;
};
