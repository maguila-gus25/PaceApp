import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { followUser, getFeed, searchUsers, unfollowUser, type FeedItem, type SocialUser } from "../utils/api";
import { formatPaceMinKm } from "../utils/pace";

function formatDistance(meters: number): string {
  return `${(meters / 1000).toFixed(2)} km`;
}

export function SocialScreen() {
  const auth = useAuthSession();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SocialUser[]>([]);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = async (cursor?: string) => {
    try {
      const token = await auth.getValidAccessToken();
      const res = await getFeed(token, cursor);
      setFeed((prev) => (cursor ? [...prev, ...res.items] : res.items));
      setNextCursor(res.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar feed.");
    }
  };

  useEffect(() => {
    void loadFeed();
  }, []);

  const handleSearch = async () => {
    try {
      setError(null);
      const token = await auth.getValidAccessToken();
      setResults(await searchUsers(token, query.trim()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha na busca.");
    }
  };

  const handleFollowToggle = async (userId: string, follow: boolean) => {
    try {
      const token = await auth.getValidAccessToken();
      if (follow) await followUser(token, userId);
      else await unfollowUser(token, userId);
      await loadFeed();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao seguir usuário.");
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Social</Text>
      <View style={styles.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          style={styles.input}
          placeholder="Buscar usuários"
          placeholderTextColor="#6b7280"
        />
        <Pressable style={styles.btn} onPress={() => void handleSearch()}>
          <Text style={styles.btnText}>Buscar</Text>
        </Pressable>
      </View>
      {results.map((user) => (
        <View key={user.id} style={styles.card}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.meta}>{user.bio ?? "Sem bio"}</Text>
          <View style={styles.row}>
            <Pressable style={styles.btnSecondary} onPress={() => void handleFollowToggle(user.id, true)}>
              <Text style={styles.btnSecondaryText}>Seguir</Text>
            </Pressable>
            <Pressable style={styles.btnSecondary} onPress={() => void handleFollowToggle(user.id, false)}>
              <Text style={styles.btnSecondaryText}>Deixar de seguir</Text>
            </Pressable>
          </View>
        </View>
      ))}

      <Text style={styles.subtitle}>Feed</Text>
      {feed.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.name}>{item.user.name}</Text>
          <Text style={styles.meta}>
            {formatDistance(item.distanceMeters)} · {formatPaceMinKm(item.avgPaceSecPerKm)}
          </Text>
          <Text style={styles.meta}>{new Date(item.createdAt).toLocaleString()}</Text>
        </View>
      ))}
      {nextCursor ? (
        <Pressable style={styles.btnSecondary} onPress={() => void loadFeed(nextCursor)}>
          <Text style={styles.btnSecondaryText}>Carregar mais</Text>
        </Pressable>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, gap: 10, paddingBottom: 32 },
  title: { color: "#f9fafb", fontSize: 26, fontWeight: "700" },
  subtitle: { color: "#d1d5db", fontSize: 18, fontWeight: "700", marginTop: 8 },
  searchRow: { flexDirection: "row", gap: 8 },
  row: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#374151",
    borderRadius: 10,
    paddingHorizontal: 12,
    color: "#f9fafb",
  },
  btn: { backgroundColor: "#10b981", borderRadius: 10, paddingHorizontal: 14, justifyContent: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
  btnSecondary: { borderWidth: 1, borderColor: "#4b5563", borderRadius: 8, padding: 8 },
  btnSecondaryText: { color: "#d1d5db", fontSize: 12 },
  card: { backgroundColor: "#1f2937", borderRadius: 12, padding: 12, gap: 4 },
  name: { color: "#f9fafb", fontWeight: "700" },
  meta: { color: "#9ca3af", fontSize: 13 },
  error: { color: "#fca5a5", fontSize: 12 },
});

