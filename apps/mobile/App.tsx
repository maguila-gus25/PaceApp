import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useGPS } from "./hooks/useGPS";

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${meters.toFixed(0)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export default function App() {
  const gps = useGPS();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>PaceApp</Text>
        <Text style={styles.subtitle}>Dia 4 — GPS + Haversine</Text>

        {gps.error ? <Text style={styles.error}>{gps.error}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.label}>Permissão</Text>
          <Text style={styles.value}>{gps.permission ?? "…"}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Distância acumulada</Text>
          <Text style={styles.metric}>{formatDistance(gps.distanceMeters)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Pontos gravados</Text>
          <Text style={styles.value}>{gps.points.length}</Text>
        </View>

        {gps.lastPoint ? (
          <View style={styles.card}>
            <Text style={styles.label}>Última posição</Text>
            <Text style={styles.mono}>
              {gps.lastPoint.lat.toFixed(6)}, {gps.lastPoint.lng.toFixed(6)}
            </Text>
          </View>
        ) : null}

        <View style={styles.buttons}>
          {!gps.isTracking ? (
            <Pressable
              style={[styles.btn, styles.btnPrimary]}
              onPress={() => void gps.startTracking()}
            >
              <Text style={styles.btnText}>Iniciar rastreamento</Text>
            </Pressable>
          ) : (
            <Pressable style={[styles.btn, styles.btnStop]} onPress={gps.stopTracking}>
              <Text style={styles.btnText}>Parar</Text>
            </Pressable>
          )}
          <Pressable
            style={[styles.btn, styles.btnGhost]}
            onPress={gps.resetTrack}
            disabled={gps.isTracking}
          >
            {gps.isTracking ? (
              <ActivityIndicator color="#9ca3af" />
            ) : (
              <Text style={styles.btnGhostText}>Limpar dados</Text>
            )}
          </Pressable>
        </View>

        <Text style={styles.hint}>
          Ao ar livre ou próximo à janela, aguarde alguns segundos para o GPS fixar. A distância usa Haversine entre
          leituras consecutivas.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#111827",
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
    gap: 14,
  },
  title: {
    color: "#f9fafb",
    fontSize: 28,
    fontWeight: "700",
  },
  subtitle: {
    color: "#9ca3af",
    fontSize: 15,
    marginBottom: 8,
  },
  error: {
    color: "#fca5a5",
    fontSize: 14,
  },
  card: {
    backgroundColor: "#1f2937",
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  label: {
    color: "#9ca3af",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  value: {
    color: "#e5e7eb",
    fontSize: 16,
  },
  metric: {
    color: "#34d399",
    fontSize: 28,
    fontWeight: "700",
  },
  mono: {
    color: "#e5e7eb",
    fontFamily: "Menlo",
    fontSize: 13,
  },
  buttons: {
    gap: 10,
    marginTop: 8,
  },
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPrimary: {
    backgroundColor: "#10b981",
  },
  btnStop: {
    backgroundColor: "#ef4444",
  },
  btnGhost: {
    borderWidth: 1,
    borderColor: "#374151",
  },
  btnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  btnGhostText: {
    color: "#9ca3af",
    fontSize: 15,
  },
  hint: {
    color: "#6b7280",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
  },
});
