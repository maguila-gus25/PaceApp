import Constants from "expo-constants";
import { Platform } from "react-native";

function inferExpoHostApiUrl(): string | null {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) return null;
  const host = hostUri.split(":")[0];
  if (!host) return null;
  return `http://${host}:3333`;
}

export function resolveApiBaseUrl(): string | null {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv;

  const fromExpoHost = inferExpoHostApiUrl();
  if (fromExpoHost) return fromExpoHost;

  if (Platform.OS === "android") return "http://10.0.2.2:3333";
  return "http://localhost:3333";
}

/** ngrok free tier may inject an HTML interstitial; this header skips it for API clients. */
export function ngrokSkipHeaders(): Record<string, string> {
  const base = process.env.EXPO_PUBLIC_API_URL?.trim() ?? "";
  if (/ngrok-free\.(app|dev)|ngrok-free\.dev|\.ngrok\.io/i.test(base)) {
    return { "ngrok-skip-browser-warning": "true" };
  }
  return {};
}

export function mergeApiHeaders(headers: Record<string, string | undefined> = {}): Record<string, string> {
  const out: Record<string, string> = { ...ngrokSkipHeaders() };
  for (const [k, v] of Object.entries(headers)) {
    if (v !== undefined && v !== "") out[k] = v;
  }
  return out;
}
