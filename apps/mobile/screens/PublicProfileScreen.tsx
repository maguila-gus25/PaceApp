import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { getPublicRuns, getPublicUser, type PublicRun, type PublicUser } from "../utils/api";
import { formatPaceMinKm } from "../utils/pace";

function formatDistance(meters: number): string {
  return `${(meters / 1000).toFixed(2)} km`;
}

export function PublicProfileScreen() {
  const [userId, setUserId] = useState("");
  const [user, setUser] = useState<PublicUser | null>(null);
  const [runs, setRuns] = useState<PublicRun[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    setError(null);
    setUser(null);
    setRuns([]);
    try {
      const [nextUser, nextRuns] = await Promise.all([getPublicUser(userId.trim()), getPublicRuns(userId.trim())]);
      setUser(nextUser);
      setRuns(nextRuns);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao buscar perfil.");
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Perfil público</Text>
      <TextInput
        value={userId}
        onChangeText={setUserId}
        style={styles.input}
        placeholder="ID do usuário"
        placeholderTextColor="#6b7280"
      />
      <Pressable style={styles.btn} onPress={() => void handleSearch()}>
        <Text style={styles.btnText}>Buscar</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {user ? (
        <View style={styles.card}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.meta}>{user.bio ?? "Sem bio."}</Text>
          <Text style={styles.meta}>
            {user.totalRuns} corridas · {formatDistance(user.totalDistanceM)}
          </Text>
        </View>
      ) : null}

      {runs.slice(0, 6).map((run) => (
        <View key={run.id} style={styles.card}>
          <Text style={styles.meta}>{new Date(run.startedAt).toLocaleDateString()}</Text>
          <Text style={styles.meta}>
            {formatDistance(run.distanceMeters)} · {formatPaceMinKm(run.avgPaceSecPerKm)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 20, gap: 10 },
  title: { color: "#f9fafb", fontSize: 26, fontWeight: "700" },
  input: {
    borderWidth: 1,
    borderColor: "#374151",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: "#f9fafb",
  },
  btn: { backgroundColor: "#10b981", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
  card: { backgroundColor: "#1f2937", borderRadius: 12, padding: 12, gap: 4 },
  name: { color: "#f9fafb", fontSize: 18, fontWeight: "700" },
  meta: { color: "#d1d5db", fontSize: 14 },
  error: { color: "#fca5a5", fontSize: 13 },
});
