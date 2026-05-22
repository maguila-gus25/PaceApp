import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { GlassCard } from "../components/GlassCard";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { colors, radius, spacing } from "../theme";
import { getDashboard, type DashboardData } from "../utils/api";
import { formatElapsed } from "../utils/pace";

function formatDistance(meters: number): string {
  return `${(meters / 1000).toFixed(2)} km`;
}

function StatCard({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <GlassCard style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, accent && styles.statValueAccent]}>{value}</Text>
    </GlassCard>
  );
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
    return () => { mounted = false; };
  }, [auth]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {/* Hero header */}
      <View style={styles.header}>
        <Text style={styles.screenLabel}>Dashboard</Text>
        {data ? (
          <View style={styles.heroCard}>
            <LinearGradient
              colors={["rgba(48,209,88,0.15)", "rgba(48,209,88,0.05)"]}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
            <View style={styles.heroCardBorder} />
            <Text style={styles.heroLabel}>Total percorrido</Text>
            <Text style={styles.heroValue}>{formatDistance(data.totalDistanceM)}</Text>
          </View>
        ) : null}
      </View>

      {!data ? (
        <GlassCard style={styles.loadingCard}>
          <Text style={styles.loadingText}>{error ?? "Carregando..."}</Text>
        </GlassCard>
      ) : (
        <>
          <View style={styles.grid}>
            <StatCard label="Corridas" value={String(data.totalRuns)} accent />
            <StatCard label="Neste mês" value={String(data.runsThisMonth)} accent />
          </View>
          <View style={styles.grid}>
            <StatCard label="PR 5K" value={data.pr5kSec ? formatElapsed(data.pr5kSec) : "—"} />
            <StatCard label="PR 10K" value={data.pr10kSec ? formatElapsed(data.pr10kSec) : "—"} />
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  header: { gap: spacing.md, marginBottom: spacing.sm },
  screenLabel: {
    color: colors.textPrimary,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  heroCard: {
    borderRadius: radius.xl,
    overflow: "hidden",
    borderWidth: 0.5,
    borderColor: "rgba(48,209,88,0.35)",
    padding: spacing.lg,
    gap: 6,
  },
  heroCardBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 0.5,
    backgroundColor: "rgba(48,209,88,0.5)",
  },
  heroLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  heroValue: {
    color: colors.accent,
    fontSize: 48,
    fontWeight: "700",
    letterSpacing: -1,
  },
  grid: { flexDirection: "row", gap: spacing.sm },
  statCard: { flex: 1, gap: 6 },
  statLabel: {
    color: colors.textTertiary,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  statValueAccent: { color: colors.accent },
  loadingCard: {},
  loadingText: { color: colors.textSecondary, fontSize: 15 },
});
