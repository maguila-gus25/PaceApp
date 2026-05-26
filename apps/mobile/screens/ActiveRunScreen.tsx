import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { GlassButton } from "../components/GlassButton";
import { GlassCard } from "../components/GlassCard";
import { useGpsTracking } from "../providers/ActiveRunSessionProvider";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { useActiveRunStore } from "../stores/activeRunStore";
import { colors, radius, spacing } from "../theme";
import { enqueuePendingRun, saveRun } from "../utils/api";
import { formatElapsed, formatPaceMinKm, paceSecPerKm } from "../utils/pace";

function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters.toFixed(0)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function ActiveRunScreen() {
  const gps = useGpsTracking();
  const auth = useAuthSession();
  const [saveError, setSaveError] = useState<string | null>(null);

  const mapCoordinates = gps.points.map((p) => ({ latitude: p.lat, longitude: p.lng }));
  const lastMapPoint = mapCoordinates[mapCoordinates.length - 1];

  const status = useActiveRunStore((s) => s.status);
  const elapsedSeconds = useActiveRunStore((s) => s.elapsedSeconds);
  const distanceMeters = useActiveRunStore((s) => s.distanceMeters);
  const start = useActiveRunStore((s) => s.start);
  const pause = useActiveRunStore((s) => s.pause);
  const resume = useActiveRunStore((s) => s.resume);
  const stop = useActiveRunStore((s) => s.stop);
  const setDistanceMeters = useActiveRunStore((s) => s.setDistanceMeters);

  useEffect(() => {
    if (status === "running" || status === "paused") {
      setDistanceMeters(gps.distanceMeters);
    }
  }, [gps.distanceMeters, setDistanceMeters, status]);

  const pace = paceSecPerKm(elapsedSeconds, distanceMeters);
  const canFinish = elapsedSeconds > 0 && gps.points.length > 0;

  const handleStart = () => {
    setSaveError(null);
    start();
    void gps.startTracking();
  };

  const handlePause = () => { pause(); gps.pauseTracking(); };
  const handleResume = () => { resume(); void gps.resumeTracking(); };

  const handleStop = async () => {
    const statusSnap = status;
    const routeSnap = [...gps.points];
    const elapsedSnap = elapsedSeconds;
    const distanceSnap = distanceMeters;
    const finishedAt = new Date();
    const startedAt = new Date(finishedAt.getTime() - elapsedSnap * 1000);

    gps.stopTracking();
    stop();
    let canReset = true;

    if (statusSnap !== "idle" && canFinish) {
      try {
        setSaveError(null);
        const saved = await saveRun({
          startedAt,
          finishedAt,
          durationSeconds: elapsedSnap,
          distanceMeters: distanceSnap,
          routePolyline: routeSnap,
          accessToken: await auth.getValidAccessToken(),
        });
        if (!saved.id) throw new Error("Resposta inválida ao salvar corrida.");
      } catch (e) {
        try {
          await enqueuePendingRun({
            startedAt,
            finishedAt,
            durationSeconds: elapsedSnap,
            distanceMeters: distanceSnap,
            routePolyline: routeSnap,
            accessToken: "",
          });
          setSaveError(`Corrida salva offline — será sincronizada ao reconectar.`);
        } catch {
          canReset = false;
          setSaveError("Falha ao salvar. Dados mantidos para nova tentativa.");
        }
      }
    }

    if (canReset) gps.resetTrack();
  };

  const isIdle = status === "idle";
  const isRunning = status === "running";
  const isPaused = status === "paused";

  const statusLabel = isIdle ? "Parado" : isRunning ? "Em andamento" : "Pausado";
  const statusColor = isRunning ? colors.accent : isPaused ? colors.warning : colors.textTertiary;

  return (
    <View style={styles.root}>
      {/* Map fills the screen */}
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: lastMapPoint?.latitude ?? -23.55052,
          longitude: lastMapPoint?.longitude ?? -46.633308,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        }}
        region={
          lastMapPoint
            ? {
                latitude: lastMapPoint.latitude,
                longitude: lastMapPoint.longitude,
                latitudeDelta: 0.008,
                longitudeDelta: 0.008,
              }
            : undefined
        }
        mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
      >
        {mapCoordinates.length > 1 && (
          <Polyline coordinates={mapCoordinates} strokeColor={colors.accent} strokeWidth={4} />
        )}
        {lastMapPoint && <Marker coordinate={lastMapPoint} />}
      </MapView>

      {/* Status badge */}
      <View style={styles.badgeRow}>
        <View style={styles.badge}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.6)' }]} />
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.badgeText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      {/* Bottom glass panel */}
      <View style={styles.panel}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.75)' }]} />
        <View style={styles.panelOverlay} />

        {/* Timer */}
        <View style={styles.timerRow}>
          <Text style={styles.timer}>{formatElapsed(elapsedSeconds)}</Text>
          <Text style={styles.timerLabel}>tempo</Text>
        </View>

        {/* Metrics */}
        <View style={styles.metricsRow}>
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{formatDistance(distanceMeters)}</Text>
            <Text style={styles.metricLabel}>distância</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{formatPaceMinKm(pace)}</Text>
            <Text style={styles.metricLabel}>pace / km</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metric}>
            <Text style={styles.metricValue}>{gps.points.length}</Text>
            <Text style={styles.metricLabel}>pontos GPS</Text>
          </View>
        </View>

        {/* Error */}
        {(gps.error || saveError) ? (
          <Text style={styles.error}>{gps.error ?? saveError}</Text>
        ) : null}

        {/* Actions */}
        <View style={styles.actions}>
          {isIdle && (
            <GlassButton label="Iniciar corrida" onPress={handleStart} style={styles.actionBtn} />
          )}
          {isRunning && (
            <View style={styles.actionRow}>
              <GlassButton label="Pausar" onPress={handlePause} variant="warning" style={styles.actionHalf} />
              <GlassButton label="Encerrar" onPress={() => void handleStop()} variant="ghost" style={styles.actionHalf} />
            </View>
          )}
          {isPaused && (
            <View style={styles.actionRow}>
              <GlassButton label="Retomar" onPress={handleResume} style={styles.actionHalf} />
              <GlassButton label="Encerrar" onPress={() => void handleStop()} variant="danger" style={styles.actionHalf} />
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  badgeRow: {
    position: "absolute",
    top: 16,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    overflow: "hidden",
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  panel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: "hidden",
    borderTopWidth: 0.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  panelOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  timerRow: {
    alignItems: "center",
    gap: 2,
  },
  timer: {
    color: colors.textPrimary,
    fontSize: 60,
    fontWeight: "200",
    fontVariant: ["tabular-nums"],
    letterSpacing: -1,
  },
  timerLabel: {
    color: colors.textTertiary,
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  metricsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  metric: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  metricValue: {
    color: colors.accent,
    fontSize: 20,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  metricLabel: {
    color: colors.textTertiary,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  metricDivider: {
    width: 0.5,
    height: 32,
    backgroundColor: colors.border,
  },
  error: {
    color: colors.danger,
    fontSize: 12,
    textAlign: "center",
  },
  actions: {},
  actionBtn: {},
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  actionHalf: { flex: 1 },
});
