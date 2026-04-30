import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import MapView, { Polyline } from "react-native-maps";
import { Bar, CartesianChart } from "victory-native";
import { useAuthSession } from "../providers/AuthSessionProvider";
import {
  getLatestRun,
  getMySubscription,
  getRunAnalysis,
  requestRunAnalysis,
  type RunDetail,
} from "../utils/api";
import { formatElapsed, formatPaceMinKm } from "../utils/pace";

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${meters.toFixed(0)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export function RunDetailScreen() {
  const auth = useAuthSession();
  const [run, setRun] = useState<RunDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState<string | null>(null);
  const [analysisText, setAnalysisText] = useState<string | null>(null);
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const token = await auth.getValidAccessToken();
        const latest = await getLatestRun(token);
        const sub = await getMySubscription(token);
        setIsPremium(sub.plan === "PREMIUM" && sub.status === "ACTIVE");
        if (mounted) setRun(latest);
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : "Falha ao carregar corrida.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, [auth]);

  if (!run) {
    return (
      <View style={styles.root}>
        <Text style={styles.title}>Última corrida</Text>
        <Text style={styles.empty}>
          {error ?? "Nenhuma corrida salva ainda."}
        </Text>
      </View>
    );
  }

  const coordinates = run.routePolyline.map((point) => ({
    latitude: point.lat,
    longitude: point.lng,
  }));
  const first = coordinates[0];
  const splitsData = run.splits.map((split) => ({
    x: split.kmNumber,
    y: split.paceSecPerKm,
  }));
  const handleAnalyze = async () => {
    try {
      const token = await auth.getValidAccessToken();
      await requestRunAnalysis(token, run.id);
      const analysis = await getRunAnalysis(token, run.id);
      setAnalysisStatus(analysis.status);
      setAnalysisText(analysis.summary);
    } catch (e) {
      setAnalysisText(e instanceof Error ? e.message : "Falha ao gerar análise.");
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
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
          <Text style={styles.metric}>{run.routePolyline.length}</Text>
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
      <View style={styles.card}>
        <Text style={styles.label}>Elevação acumulada</Text>
        <Text style={styles.metric}>{run.elevationGainM.toFixed(1)} m</Text>
      </View>
      {first ? (
        <View style={styles.card}>
          <Text style={styles.label}>Mapa da rota</Text>
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: first.latitude,
              longitude: first.longitude,
              latitudeDelta: 0.02,
              longitudeDelta: 0.02,
            }}
          >
            <Polyline coordinates={coordinates} strokeColor="#10b981" strokeWidth={4} />
          </MapView>
        </View>
      ) : null}
      <View style={styles.card}>
        <Text style={styles.label}>Gráfico de pace por km</Text>
        {splitsData.length === 0 ? (
          <Text style={styles.value}>Sem splits completos de 1 km.</Text>
        ) : (
          <View style={styles.chartWrap}>
            <CartesianChart data={splitsData} xKey="x" yKeys={["y"]}>
              {({ points, chartBounds }) => (
                <Bar points={points.y} chartBounds={chartBounds} color="#10b981" />
              )}
            </CartesianChart>
          </View>
        )}
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Splits</Text>
        {run.splits.length === 0 ? <Text style={styles.value}>Nenhum split disponível.</Text> : null}
        {run.splits.map((split) => (
          <View key={split.id ?? `km-${split.kmNumber}`} style={styles.splitRow}>
            <Text style={styles.value}>KM {split.kmNumber}</Text>
            <Text style={styles.metricSmall}>{formatPaceMinKm(split.paceSecPerKm)}</Text>
            <Text style={styles.value}>{formatElapsed(split.durationSec)}</Text>
          </View>
        ))}
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Análise IA</Text>
        {isPremium ? (
          <>
            <Pressable style={styles.analyzeBtn} onPress={() => void handleAnalyze()}>
              <Text style={styles.analyzeBtnText}>Gerar análise</Text>
            </Pressable>
            {analysisStatus ? <Text style={styles.value}>Status: {analysisStatus}</Text> : null}
            {analysisText ? <Text style={styles.value}>{analysisText}</Text> : null}
          </>
        ) : (
          <Text style={styles.value}>Disponível apenas para usuários Premium.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 12,
    paddingBottom: 40,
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
  map: {
    width: "100%",
    height: 220,
    borderRadius: 10,
  },
  splitRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#374151",
    paddingTop: 8,
  },
  metricSmall: {
    color: "#34d399",
    fontSize: 16,
    fontWeight: "700",
  },
  chartWrap: {
    height: 220,
  },
  analyzeBtn: {
    backgroundColor: "#065f46",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  analyzeBtnText: {
    color: "#ecfdf5",
    fontWeight: "700",
  },
});
