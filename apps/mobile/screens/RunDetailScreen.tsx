import { StyleSheet, Text, View } from "react-native";
import type { SavedRun } from "../utils/api";
import { formatElapsed, formatPaceMinKm } from "../utils/pace";

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${meters.toFixed(0)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export function RunDetailScreen({ run }: { run: SavedRun | null }) {
  if (!run) {
    return (
      <View style={styles.root}>
        <Text style={styles.title}>Última corrida</Text>
        <Text style={styles.empty}>Nenhuma corrida salva ainda.</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Última corrida</Text>
      <View style={styles.card}>
        <Text style={styles.label}>ID</Text>
        <Text style={styles.value}>{run.id}</Text>
      </View>
      <View style={styles.row}>
        <View style={styles.cardHalf}>
          <Text style={styles.label}>Distância</Text>
          <Text style={styles.metric}>{formatDistance(run.distanceMeters)}</Text>
        </View>
        <View style={styles.cardHalf}>
          <Text style={styles.label}>Duração</Text>
          <Text style={styles.metric}>{formatElapsed(run.durationSeconds)}</Text>
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.cardHalf}>
          <Text style={styles.label}>Pace médio</Text>
          <Text style={styles.metric}>{formatPaceMinKm(run.avgPaceSecPerKm)}</Text>
        </View>
        <View style={styles.cardHalf}>
          <Text style={styles.label}>Pontos da rota</Text>
          <Text style={styles.metric}>{run.pointsCount}</Text>
        </View>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Início</Text>
        <Text style={styles.value}>{new Date(run.startedAt).toLocaleString()}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Fim</Text>
        <Text style={styles.value}>{new Date(run.finishedAt).toLocaleString()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    padding: 20,
    gap: 12,
  },
  title: {
    color: "#f9fafb",
    fontSize: 26,
    fontWeight: "700",
  },
  empty: {
    color: "#9ca3af",
    fontSize: 16,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  card: {
    backgroundColor: "#1f2937",
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  cardHalf: {
    flex: 1,
    backgroundColor: "#1f2937",
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  label: {
    color: "#9ca3af",
    fontSize: 12,
    textTransform: "uppercase",
  },
  value: {
    color: "#e5e7eb",
    fontSize: 15,
  },
  metric: {
    color: "#34d399",
    fontSize: 22,
    fontWeight: "700",
  },
});
