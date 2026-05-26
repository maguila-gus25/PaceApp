import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import MapView, { Polyline } from "react-native-maps";
import { G, Rect, Svg, Text as SvgText } from "react-native-svg";
import { GlassButton } from "../components/GlassButton";
import { GlassCard } from "../components/GlassCard";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { colors, radius, spacing } from "../theme";
import {
  getLatestRun,
  getMySubscription,
  getRunAnalysis,
  requestRunAnalysis,
  type RunDetail,
} from "../utils/api";
import { formatElapsed, formatPaceMinKm } from "../utils/pace";

function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters.toFixed(0)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

function PaceBarChart({ data }: { data: { x: number; y: number }[] }) {
  const W = 300;
  const H = 160;
  const padB = 24;
  const padT = 8;
  const chartH = H - padB - padT;
  const maxY = Math.max(...data.map((d) => d.y), 1);
  const barW = Math.max(8, (W / data.length) * 0.55);
  const gap = W / data.length;

  return (
    <Svg width={W} height={H}>
      <G>
        {data.map((d, i) => {
          const barH = (d.y / maxY) * chartH;
          const x = i * gap + gap / 2 - barW / 2;
          const y = padT + chartH - barH;
          return (
            <G key={d.x}>
              <Rect x={x} y={y} width={barW} height={barH} rx={4} fill={colors.accent} opacity={0.85} />
              <SvgText x={x + barW / 2} y={H - 6} fontSize={10} fill={colors.textTertiary} textAnchor="middle">
                {d.x}
              </SvgText>
            </G>
          );
        })}
      </G>
    </Svg>
  );
}

function MetricPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricPill}>
      <Text style={styles.metricPillValue}>{value}</Text>
      <Text style={styles.metricPillLabel}>{label}</Text>
    </View>
  );
}

export function RunDetailScreen() {
  const auth = useAuthSession();
  const [run, setRun] = useState<RunDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState<string | null>(null);
  const [analysisText, setAnalysisText] = useState<string | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const token = await auth.getValidAccessToken();
        const [latest, sub] = await Promise.all([
          getLatestRun(token),
          getMySubscription(token),
        ]);
        setIsPremium(sub.plan === "PREMIUM" && sub.status === "ACTIVE");
        if (mounted) setRun(latest);
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : "Falha ao carregar corrida.");
      }
    })();
    return () => { mounted = false; };
  }, [auth]);

  const handleAnalyze = async () => {
    if (!run) return;
    setAnalyzing(true);
    try {
      const token = await auth.getValidAccessToken();
      await requestRunAnalysis(token, run.id);
      const analysis = await getRunAnalysis(token, run.id);
      setAnalysisStatus(analysis.status);
      setAnalysisText(analysis.summary);
    } catch (e) {
      setAnalysisText(e instanceof Error ? e.message : "Falha ao gerar análise.");
    } finally {
      setAnalyzing(false);
    }
  };

  if (!run) {
    return (
      <View style={styles.root}>
        <Text style={styles.title}>Última corrida</Text>
        <GlassCard>
          <Text style={styles.emptyText}>{error ?? "Nenhuma corrida salva ainda."}</Text>
        </GlassCard>
      </View>
    );
  }

  const coordinates = run.routePolyline.map((p) => ({ latitude: p.lat, longitude: p.lng }));
  const first = coordinates[0];
  const splitsData = run.splits.map((s) => ({ x: s.kmNumber, y: s.paceSecPerKm }));

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Última corrida</Text>

      {/* Hero metrics */}
      <View style={styles.heroCard}>
        <View style={styles.heroInner}>
          <MetricPill label="distância" value={formatDistance(run.distanceMeters)} />
          <View style={styles.heroDivider} />
          <MetricPill label="duração" value={formatElapsed(run.durationSeconds)} />
          <View style={styles.heroDivider} />
          <MetricPill label="pace médio" value={formatPaceMinKm(run.avgPaceSecPerKm)} />
        </View>
      </View>

      {/* Secondary metrics */}
      <View style={styles.row}>
        <GlassCard style={styles.halfCard}>
          <Text style={styles.cardLabel}>Elevação</Text>
          <Text style={styles.cardValue}>{run.elevationGainM.toFixed(1)} m</Text>
        </GlassCard>
        <GlassCard style={styles.halfCard}>
          <Text style={styles.cardLabel}>Pontos GPS</Text>
          <Text style={styles.cardValue}>{run.routePolyline.length}</Text>
        </GlassCard>
      </View>

      {/* Dates */}
      <GlassCard>
        <View style={styles.dateRow}>
          <View style={styles.dateItem}>
            <Text style={styles.cardLabel}>Início</Text>
            <Text style={styles.dateValue}>{new Date(run.startedAt).toLocaleString()}</Text>
          </View>
          <View style={styles.dateDivider} />
          <View style={styles.dateItem}>
            <Text style={styles.cardLabel}>Fim</Text>
            <Text style={styles.dateValue}>{new Date(run.finishedAt).toLocaleString()}</Text>
          </View>
        </View>
      </GlassCard>

      {/* Map */}
      {first ? (
        <GlassCard style={styles.mapCard}>
          <Text style={styles.cardLabel}>Rota</Text>
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: first.latitude,
              longitude: first.longitude,
              latitudeDelta: 0.02,
              longitudeDelta: 0.02,
            }}
            mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
          >
            <Polyline coordinates={coordinates} strokeColor={colors.accent} strokeWidth={4} />
          </MapView>
        </GlassCard>
      ) : null}

      {/* Pace chart */}
      <GlassCard style={styles.chartCard}>
        <Text style={styles.cardLabel}>Pace por km</Text>
        {splitsData.length === 0 ? (
          <Text style={styles.emptyText}>Sem splits completos de 1 km.</Text>
        ) : (
          <View style={styles.chartWrap}>
            <PaceBarChart data={splitsData} />
          </View>
        )}
      </GlassCard>

      {/* Splits */}
      {run.splits.length > 0 && (
        <GlassCard style={styles.splitsCard}>
          <Text style={styles.cardLabel}>Splits</Text>
          {run.splits.map((split) => (
            <View key={split.id ?? `km-${split.kmNumber}`} style={styles.splitRow}>
              <View style={styles.splitKm}>
                <Text style={styles.splitKmText}>KM {split.kmNumber}</Text>
              </View>
              <Text style={styles.splitPace}>{formatPaceMinKm(split.paceSecPerKm)}</Text>
              <Text style={styles.splitTime}>{formatElapsed(split.durationSec)}</Text>
            </View>
          ))}
        </GlassCard>
      )}

      {/* AI Analysis */}
      <GlassCard style={styles.aiCard}>
        <View style={styles.aiHeader}>
          <Ionicons name="sparkles" size={16} color={colors.accent} />
          <Text style={styles.aiTitle}>Análise IA</Text>
        </View>
        {isPremium ? (
          <>
            <GlassButton
              label="Gerar análise"
              onPress={() => void handleAnalyze()}
              loading={analyzing}
              variant="ghost"
            />
            {analysisStatus ? (
              <Text style={styles.analysisStatus}>Status: {analysisStatus}</Text>
            ) : null}
            {analysisText ? (
              <Text style={styles.analysisText}>{analysisText}</Text>
            ) : null}
          </>
        ) : (
          <Text style={styles.emptyText}>Disponível apenas para usuários Premium.</Text>
        )}
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  title: { color: colors.textPrimary, fontSize: 34, fontWeight: "700", letterSpacing: -0.5 },
  emptyText: { color: colors.textSecondary, fontSize: 15 },

  heroCard: {
    borderRadius: radius.xl,
    borderWidth: 0.5,
    borderColor: colors.border,
    overflow: "hidden",
    backgroundColor: colors.surface,
  },
  heroInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  metricPill: { flex: 1, alignItems: "center", gap: 4 },
  metricPillValue: {
    color: colors.accent,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  metricPillLabel: {
    color: colors.textTertiary,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  heroDivider: { width: 0.5, height: 40, backgroundColor: colors.border },

  row: { flexDirection: "row", gap: spacing.sm },
  halfCard: { flex: 1, gap: 6 },
  cardLabel: {
    color: colors.textTertiary,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  cardValue: { color: colors.textPrimary, fontSize: 22, fontWeight: "700" },

  dateRow: { flexDirection: "row", gap: spacing.sm },
  dateItem: { flex: 1, gap: 4 },
  dateValue: { color: colors.textSecondary, fontSize: 13 },
  dateDivider: { width: 0.5, backgroundColor: colors.border },

  mapCard: { gap: spacing.sm },
  map: { width: "100%", height: 200, borderRadius: radius.md, marginTop: 4 },

  chartCard: { gap: spacing.sm },
  chartWrap: { alignItems: "center", marginTop: 4 },

  splitsCard: { gap: spacing.sm },
  splitRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderTopWidth: 0.5,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  splitKm: {
    width: 52,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    paddingVertical: 3,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  splitKmText: { color: colors.textSecondary, fontSize: 12, fontWeight: "600" },
  splitPace: { flex: 1, color: colors.accent, fontSize: 16, fontWeight: "700" },
  splitTime: { color: colors.textTertiary, fontSize: 13 },

  aiCard: { gap: spacing.sm },
  aiHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  aiTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: "600" },
  analysisStatus: { color: colors.textSecondary, fontSize: 13 },
  analysisText: { color: colors.textSecondary, fontSize: 15, lineHeight: 22 },
});
