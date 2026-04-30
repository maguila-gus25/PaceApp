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
