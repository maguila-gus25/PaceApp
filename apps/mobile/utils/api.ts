import type { GpsPoint } from "../hooks/useGPS";
import { mergeApiHeaders, resolveApiBaseUrl } from "./apiBase";

const OFFLINE_QUEUE_KEY = "paceapp.offline.runs";

type RunSplit = {
  id?: string;
  kmNumber: number;
  paceSecPerKm: number;
  durationSec: number;
  elevationChange?: number;
};

export type SavedRun = {
  id: string;
  distanceMeters: number;
  durationSeconds: number;
  avgPaceSecPerKm: number;
  startedAt: string;
  finishedAt: string;
  pointsCount: number;
  splitsCount?: number;
};

export type RunDetail = {
  id: string;
  userId: string;
  startedAt: string;
  finishedAt: string;
  durationSeconds: number;
  distanceMeters: number;
  avgPaceSecPerKm: number;
  maxPaceSecPerKm: number;
  minPaceSecPerKm: number;
  elevationGainM: number;
  routePolyline: GpsPoint[];
  splits: RunSplit[];
};

export type DashboardData = {
  totalDistanceM: number;
  totalRuns: number;
  runsThisMonth: number;
  distanceThisMonthM: number;
  pr5kSec: number | null;
  pr10kSec: number | null;
};

export type PublicUser = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  totalRuns: number;
  totalDistanceM: number;
};

export type PublicRun = {
  id: string;
  startedAt: string;
  durationSeconds: number;
  distanceMeters: number;
  avgPaceSecPerKm: number;
};

export type SocialUser = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
};

export type FeedItem = {
  id: string;
  userId: string;
  distanceMeters: number;
  durationSeconds: number;
  avgPaceSecPerKm: number;
  createdAt: string;
  user: { id: string; name: string; avatarUrl: string | null };
};

export type SubscriptionData = {
  plan: "FREE" | "PREMIUM";
  status: "INACTIVE" | "ACTIVE" | "PAST_DUE" | "CANCELED";
  checkoutUrl?: string | null;
  warning?: string;
};

export type SaveRunInput = {
  startedAt: Date;
  finishedAt: Date;
  durationSeconds: number;
  distanceMeters: number;
  routePolyline: GpsPoint[];
  accessToken: string;
};

function buildApiUrl(path: string): string {
  const baseUrl = resolveApiBaseUrl();
  if (!baseUrl) throw new Error("Não foi possível resolver a URL da API. Defina EXPO_PUBLIC_API_URL.");
  return `${baseUrl.replace(/\/$/, "")}${path}`;
}

async function parseError(res: Response): Promise<Error> {
  const text = await res.text();
  return new Error(text || `Falha na API (status ${res.status})`);
}

export async function saveRun(input: SaveRunInput): Promise<SavedRun> {
  if (!input.accessToken) throw new Error("Sessão inválida. Faça login novamente.");

  const res = await fetch(buildApiUrl("/runs"), {
    method: "POST",
    headers: mergeApiHeaders({
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.accessToken}`,
    }),
    body: JSON.stringify({
      startedAt: input.startedAt.toISOString(),
      finishedAt: input.finishedAt.toISOString(),
      durationSeconds: input.durationSeconds,
      distanceMeters: Math.round(input.distanceMeters),
      routePolyline: input.routePolyline,
    }),
  });

  if (!res.ok) {
    throw await parseError(res);
  }

  return (await res.json()) as SavedRun;
}

export async function getLatestRun(accessToken: string): Promise<RunDetail | null> {
  const res = await fetch(buildApiUrl("/runs/latest"), {
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as RunDetail;
}

export async function getMyRuns(accessToken: string, limit = 20): Promise<RunDetail[]> {
  const res = await fetch(buildApiUrl(`/runs?limit=${limit}`), {
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as RunDetail[];
}

export async function getDashboard(accessToken: string): Promise<DashboardData> {
  const res = await fetch(buildApiUrl("/users/me/dashboard"), {
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as DashboardData;
}

export async function getPublicUser(userId: string): Promise<PublicUser> {
  const res = await fetch(buildApiUrl(`/users/${userId}`), { headers: mergeApiHeaders() });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as PublicUser;
}

export async function getPublicRuns(userId: string): Promise<PublicRun[]> {
  const res = await fetch(buildApiUrl(`/users/${userId}/runs`), { headers: mergeApiHeaders() });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as PublicRun[];
}

export async function createAvatarUploadUrl(
  accessToken: string,
  extension: "jpg" | "jpeg" | "png" | "webp",
  contentType: string
): Promise<{ key: string; uploadUrl: string; publicUrl: string }> {
  const res = await fetch(buildApiUrl("/users/me/avatar-upload-url"), {
    method: "POST",
    headers: mergeApiHeaders({
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    }),
    body: JSON.stringify({ extension, contentType }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as { key: string; uploadUrl: string; publicUrl: string };
}

export async function uploadFileToSignedUrl(uploadUrl: string, fileUri: string, contentType: string) {
  const blob = await (await fetch(fileUri)).blob();
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: blob,
  });
  if (!res.ok) throw new Error("Falha no upload da imagem para o storage.");
}

export async function updateMyProfile(
  accessToken: string,
  input: { name?: string; bio?: string; avatarUrl?: string }
): Promise<PublicUser> {
  const res = await fetch(buildApiUrl("/users/me"), {
    method: "PATCH",
    headers: mergeApiHeaders({
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    }),
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as PublicUser;
}

export async function enqueuePendingRun(input: SaveRunInput): Promise<void> {
  const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  const list = raw ? (JSON.parse(raw) as SaveRunInput[]) : [];
  list.push(input);
  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list));
}

export async function getPendingRuns(): Promise<SaveRunInput[]> {
  const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  return raw ? (JSON.parse(raw) as SaveRunInput[]) : [];
}

export async function syncPendingRuns(getAccessToken: () => Promise<string>): Promise<number> {
  const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
  const queue = await getPendingRuns();
  if (queue.length === 0) return 0;

  const pending: SaveRunInput[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const token = await getAccessToken();
      await saveRun({ ...item, startedAt: new Date(item.startedAt), finishedAt: new Date(item.finishedAt), accessToken: token });
      synced += 1;
    } catch {
      pending.push(item);
    }
  }

  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(pending));
  return synced;
}

export async function searchUsers(accessToken: string, query: string): Promise<SocialUser[]> {
  const res = await fetch(buildApiUrl(`/social/search?q=${encodeURIComponent(query)}`), {
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as SocialUser[];
}

export async function followUser(accessToken: string, userId: string): Promise<void> {
  const res = await fetch(buildApiUrl(`/social/follow/${userId}`), {
    method: "POST",
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
}

export async function unfollowUser(accessToken: string, userId: string): Promise<void> {
  const res = await fetch(buildApiUrl(`/social/follow/${userId}`), {
    method: "DELETE",
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
}

export async function getFeed(
  accessToken: string,
  cursor?: string
): Promise<{ items: FeedItem[]; nextCursor: string | null }> {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  const res = await fetch(buildApiUrl(`/social/feed${query}`), {
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as { items: FeedItem[]; nextCursor: string | null };
}

export async function requestRunAnalysis(accessToken: string, runId: string): Promise<void> {
  const res = await fetch(buildApiUrl(`/ai/analyze/${runId}`), {
    method: "POST",
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
}

export async function getRunAnalysis(
  accessToken: string,
  runId: string
): Promise<{ status: string; summary: string | null }> {
  const res = await fetch(buildApiUrl(`/ai/analysis/${runId}`), {
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as { status: string; summary: string | null };
}

export async function registerPushToken(accessToken: string, expoPushToken: string): Promise<void> {
  const res = await fetch(buildApiUrl("/notifications/register-device"), {
    method: "POST",
    headers: mergeApiHeaders({
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    }),
    body: JSON.stringify({ expoPushToken }),
  });
  if (!res.ok) throw await parseError(res);
}

export async function createBillingCheckout(accessToken: string): Promise<SubscriptionData> {
  const res = await fetch(buildApiUrl("/billing/checkout"), {
    method: "POST",
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as SubscriptionData;
}

export async function getMySubscription(accessToken: string): Promise<SubscriptionData> {
  const res = await fetch(buildApiUrl("/billing/me-subscription"), {
    headers: mergeApiHeaders({ Authorization: `Bearer ${accessToken}` }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as SubscriptionData;
}
