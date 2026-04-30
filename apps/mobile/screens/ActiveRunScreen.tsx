import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useGPS } from "../hooks/useGPS";
import { useRunTimer } from "../hooks/useRunTimer";
import { useActiveRunStore } from "../stores/activeRunStore";
import { formatElapsed, formatPaceMinKm, paceSecPerKm } from "../utils/pace";

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${meters.toFixed(0)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export function ActiveRunScreen() {
  const gps = useGPS();
  useRunTimer();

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

  const handleStart = () => {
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

  const handleStop = () => {
    stop();
    gps.stopTracking();
    gps.resetTrack();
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

      {gps.error ? <Text style={styles.error}>{gps.error}</Text> : null}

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
            <Pressable style={[styles.btn, styles.btnGhost]} onPress={handleStop}>
              <Text style={styles.btnGhostText}>Encerrar</Text>
            </Pressable>
          </View>
        ) : null}

        {status === "paused" ? (
          <View style={styles.rowBtns}>
            <Pressable style={[styles.btn, styles.btnGo, styles.btnHalf]} onPress={handleResume}>
              <Text style={styles.btnText}>Retomar</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnStop, styles.btnHalf]} onPress={handleStop}>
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
