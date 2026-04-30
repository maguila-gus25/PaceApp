import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { useGpsTracking } from "../providers/ActiveRunSessionProvider";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { useActiveRunStore } from "../stores/activeRunStore";
import { enqueuePendingRun, saveRun } from "../utils/api";
import { formatElapsed, formatPaceMinKm, paceSecPerKm } from "../utils/pace";

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${meters.toFixed(0)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export function ActiveRunScreen() {
  const gps = useGpsTracking();
  const auth = useAuthSession();
  const [saveError, setSaveError] = useState<string | null>(null);
  const mapCoordinates = gps.points.map((point) => ({
    latitude: point.lat,
    longitude: point.lng,
  }));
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

  const handlePause = () => {
    pause();
    gps.pauseTracking();
  };

  const handleResume = () => {
    resume();
    void gps.resumeTracking();
  };

  const handleStop = async () => {
    const statusBeforeStop = status;
    const routeBeforeStop = [...gps.points];
    const elapsedBeforeStop = elapsedSeconds;
    const distanceBeforeStop = distanceMeters;
    const finishedAt = new Date();
    const startedAt = new Date(finishedAt.getTime() - elapsedBeforeStop * 1000);

    gps.stopTracking();
    stop();
    let canResetTrack = true;

    if (statusBeforeStop !== "idle" && canFinish) {
      try {
        setSaveError(null);
        const saved = await saveRun({
          startedAt,
          finishedAt,
          durationSeconds: elapsedBeforeStop,
          distanceMeters: distanceBeforeStop,
          routePolyline: routeBeforeStop,
          accessToken: await auth.getValidAccessToken(),
        });
        if (!saved.id) throw new Error("Resposta inválida ao salvar corrida.");
      } catch (e) {
        try {
          await enqueuePendingRun({
            startedAt,
            finishedAt,
            durationSeconds: elapsedBeforeStop,
            distanceMeters: distanceBeforeStop,
            routePolyline: routeBeforeStop,
            accessToken: "",
          });
          const msg = e instanceof Error ? e.message : "Falha ao salvar corrida.";
          setSaveError(`${msg} Corrida salva offline e será sincronizada ao reconectar.`);
        } catch (queueError) {
          canResetTrack = false;
          const originalError = e instanceof Error ? e.message : "Falha ao salvar corrida.";
          const queueErrorMessage =
            queueError instanceof Error ? queueError.message : "Falha ao enfileirar corrida offline.";
          setSaveError(
            `${originalError} Também falhou o fallback offline (${queueErrorMessage}). Os dados foram mantidos para tentar novamente.`
          );
        }
      }
    }

    if (canResetTrack) {
      gps.resetTrack();
    }
  };

  const statusLabel =
    status === "idle" ? "Parado" : status === "running" ? "Em andamento" : "Pausado";

  return (
    <View style={styles.root}>
      <Text style={styles.badge}>{statusLabel}</Text>

      <View style={styles.hero}>
        <Text style={styles.timer}>{formatElapsed(elapsedSeconds)}</Text>
        <Text style={styles.timerLabel}>tempo</Text>
      </View>

      <View style={styles.row}>
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>Distância</Text>
          <Text style={styles.metricValue}>{formatDistance(distanceMeters)}</Text>
        </View>
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>Pace médio</Text>
          <Text style={styles.metricValue}>{formatPaceMinKm(pace)}</Text>
        </View>
      </View>

      <View style={styles.mapCard}>
        <Text style={styles.metricLabel}>Rota ao vivo</Text>
        <MapView
          style={styles.map}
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
        >
          {mapCoordinates.length > 1 ? (
            <Polyline coordinates={mapCoordinates} strokeColor="#10b981" strokeWidth={4} />
          ) : null}
          {lastMapPoint ? <Marker coordinate={lastMapPoint} title="Posição atual" /> : null}
        </MapView>
      </View>

      {gps.error ? <Text style={styles.error}>{gps.error}</Text> : null}
      {saveError ? <Text style={styles.error}>{saveError}</Text> : null}

      <View style={styles.actions}>
        {status === "idle" ? (
          <Pressable style={[styles.btn, styles.btnGo]} onPress={handleStart}>
            <Text style={styles.btnText}>Iniciar corrida</Text>
          </Pressable>
        ) : null}

        {status === "running" ? (
          <View style={styles.runningActions}>
            <Pressable style={[styles.btn, styles.btnWarn]} onPress={handlePause}>
              <Text style={styles.btnText}>Pausar</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnGhost]} onPress={() => void handleStop()}>
              <Text style={styles.btnGhostText}>Encerrar</Text>
            </Pressable>
          </View>
        ) : null}

        {status === "paused" ? (
          <View style={styles.rowBtns}>
            <Pressable style={[styles.btn, styles.btnGo, styles.btnHalf]} onPress={handleResume}>
              <Text style={styles.btnText}>Retomar</Text>
            </Pressable>
            <Pressable
              style={[styles.btn, styles.btnStop, styles.btnHalf]}
              onPress={() => void handleStop()}
            >
              <Text style={styles.btnText}>Encerrar</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View style={styles.footWrap}>
        <Text style={styles.foot}>
          GPS: {gps.isTracking ? "ativo" : "inativo"} · pontos {gps.points.length}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    padding: 20,
    gap: 16,
  },
  badge: {
    alignSelf: "center",
    color: "#9ca3af",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  hero: {
    alignItems: "center",
    paddingVertical: 24,
  },
  timer: {
    color: "#f9fafb",
    fontSize: 56,
    fontVariant: ["tabular-nums"],
    fontWeight: "200",
  },
  timerLabel: {
    color: "#6b7280",
    fontSize: 14,
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  metricBox: {
    flex: 1,
    backgroundColor: "#1f2937",
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  mapCard: {
    backgroundColor: "#1f2937",
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  map: {
    width: "100%",
    height: 220,
    borderRadius: 10,
  },
  metricLabel: {
    color: "#9ca3af",
    fontSize: 12,
    textTransform: "uppercase",
  },
  metricValue: {
    color: "#34d399",
    fontSize: 22,
    fontWeight: "700",
  },
  error: {
    color: "#fca5a5",
    fontSize: 14,
    textAlign: "center",
  },
  actions: {
    marginTop: 12,
    gap: 10,
  },
  runningActions: {
    gap: 10,
  },
  rowBtns: {
    flexDirection: "row",
    gap: 10,
  },
  btn: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  btnHalf: {
    flex: 1,
  },
  btnGo: {
    backgroundColor: "#10b981",
  },
  btnWarn: {
    backgroundColor: "#f59e0b",
  },
  btnStop: {
    backgroundColor: "#ef4444",
  },
  btnGhost: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#4b5563",
  },
  btnGhostText: {
    color: "#9ca3af",
    fontSize: 16,
    fontWeight: "600",
  },
  btnText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
  },
  footWrap: {
    flex: 1,
    justifyContent: "flex-end",
    paddingBottom: 8,
  },
  foot: {
    color: "#4b5563",
    fontSize: 12,
    textAlign: "center",
  },
});
