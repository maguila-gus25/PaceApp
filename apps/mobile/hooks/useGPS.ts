import * as Location from "expo-location";
import { useCallback, useEffect, useRef, useState } from "react";
import { haversineMeters, type LatLng } from "../utils/haversine";

export type GpsPoint = LatLng & { timestamp: number; altitude?: number | null };

export function useGPS() {
  const [permission, setPermission] = useState<Location.PermissionStatus | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [lastPoint, setLastPoint] = useState<GpsPoint | null>(null);
  const [points, setPoints] = useState<GpsPoint[]>([]);
  const [error, setError] = useState<string | null>(null);

  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const previousRef = useRef<LatLng | null>(null);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    setPermission(status);
    return status === Location.PermissionStatus.GRANTED;
  }, []);

  const beginWatch = useCallback(async (resetPath: boolean) => {
    if (resetPath) {
      previousRef.current = null;
      setDistanceMeters(0);
      setPoints([]);
      setLastPoint(null);
    }

    const sub = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: 1,
      },
      (location) => {
        const { latitude, longitude } = location.coords;
        const ts =
          typeof location.timestamp === "number" && !Number.isNaN(location.timestamp)
            ? location.timestamp
            : Date.now();
        const current: GpsPoint = {
          lat: latitude,
          lng: longitude,
          timestamp: ts,
          altitude: typeof location.coords.altitude === "number" ? location.coords.altitude : null,
        };
        setLastPoint(current);
        setPoints((prev) => [...prev, current]);
        if (previousRef.current) {
          const segment = haversineMeters(previousRef.current, current);
          setDistanceMeters((m) => m + segment);
        }
        previousRef.current = { lat: latitude, lng: longitude };
      }
    );
    subscriptionRef.current = sub;
    setIsTracking(true);
  }, []);

  const startTracking = useCallback(async () => {
    setError(null);
    const granted = await requestPermission();
    if (!granted) {
      setError("Permissão de localização negada.");
      return;
    }
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    await beginWatch(true);
  }, [beginWatch, requestPermission]);

  const pauseTracking = useCallback(() => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    setIsTracking(false);
  }, []);

  const resumeTracking = useCallback(async () => {
    setError(null);
    const granted = await requestPermission();
    if (!granted) {
      setError("Permissão de localização negada.");
      return;
    }
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    await beginWatch(false);
  }, [beginWatch, requestPermission]);

  const stopTracking = useCallback(() => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
    previousRef.current = null;
    setIsTracking(false);
  }, []);

  const resetTrack = useCallback(() => {
    stopTracking();
    setDistanceMeters(0);
    setPoints([]);
    setLastPoint(null);
    setError(null);
  }, [stopTracking]);

  useEffect(() => {
    let cancelled = false;
    void Location.getForegroundPermissionsAsync().then(({ status }) => {
      if (!cancelled) {
        setPermission(status);
      }
    });
    return () => {
      cancelled = true;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, []);

  return {
    permission,
    isTracking,
    distanceMeters,
    lastPoint,
    points,
    error,
    requestPermission,
    startTracking,
    pauseTracking,
    resumeTracking,
    stopTracking,
    resetTrack,
  };
}
