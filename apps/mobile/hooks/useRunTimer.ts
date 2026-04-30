import { useEffect, useRef } from "react";
import { useActiveRunStore } from "../stores/activeRunStore";

/** Incrementa `elapsedSeconds` no store a cada 1s enquanto status for `running`. */
export function useRunTimer() {
  const status = useActiveRunStore((s) => s.status);
  const tick = useActiveRunStore((s) => s.tick);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (status !== "running") {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }
    intervalRef.current = setInterval(() => {
      tick();
    }, 1000);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [status, tick]);
}
