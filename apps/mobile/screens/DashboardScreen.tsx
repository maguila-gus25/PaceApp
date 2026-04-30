import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { getDashboard, type DashboardData } from "../utils/api";
import { formatElapsed } from "../utils/pace";

function formatDistance(meters: number): string {
  return `${(meters / 1000).toFixed(2)} km`;
}

export function DashboardScreen() {
  const auth = useAuthSession();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const token = await auth.getValidAccessToken();
        const next = await getDashboard(token);
        if (mounted) setData(next);
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : "Falha ao carregar dashboard.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, [auth]);

  if (!data) {
    return (
      <View style={styles.root}>
        <Text style={styles.title}>Dashboard</Text>
        <Text style={styles.value}>{error ?? "Carregando..."}</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Dashboard</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Distância total</Text>
        <Text style={styles.metric}>{formatDistance(data.totalDistanceM)}</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.cardHalf}>
          <Text style={styles.label}>Corridas</Text>
          <Text style={styles.metric}>{data.totalRuns}</Text>
        </View>
        <View style={styles.cardHalf}>
          <Text style={styles.label}>No mês</Text>
          <Text style={styles.metric}>{data.runsThisMonth}</Text>
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.cardHalf}>
          <Text style={styles.label}>PR 5K</Text>
          <Text style={styles.metric}>{data.pr5kSec ? formatElapsed(data.pr5kSec) : "--:--"}</Text>
        </View>
        <View style={styles.cardHalf}>
          <Text style={styles.label}>PR 10K</Text>
          <Text style={styles.metric}>{data.pr10kSec ? formatElapsed(data.pr10kSec) : "--:--"}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 20, gap: 12 },
  title: { color: "#f9fafb", fontSize: 26, fontWeight: "700" },
  card: { backgroundColor: "#1f2937", borderRadius: 12, padding: 14, gap: 6 },
  cardHalf: { flex: 1, backgroundColor: "#1f2937", borderRadius: 12, padding: 14, gap: 6 },
  row: { flexDirection: "row", gap: 10 },
  label: { color: "#9ca3af", fontSize: 12, textTransform: "uppercase" },
  value: { color: "#e5e7eb", fontSize: 15 },
  metric: { color: "#34d399", fontSize: 22, fontWeight: "700" },
});
