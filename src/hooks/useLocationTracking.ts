import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import type { UserCoordinates } from '../services/reportStream';

export type LocationPermissionState = 'undetermined' | 'granted' | 'denied';

export interface LocationTrackingResult {
  location: UserCoordinates | null;
  accuracy: number | null;
  speed: number | null;
  distanceInterval: number;
  isTracking: boolean;
  isGpsEnabled: boolean | null;
  permissionStatus: LocationPermissionState;
  error: string | null;
  startTracking: () => Promise<boolean>;
  stopTracking: () => void;
  refreshOnce: () => Promise<UserCoordinates | null>;
}

/**
 * Menghitung distanceInterval adaptif sesuai kontrak Week 9:
 * - 5m untuk kecepatan <= 1 m/s
 * - 10m untuk kecepatan > 1..4 m/s
 * - 15m untuk kecepatan > 4 m/s
 */
export function getAdaptiveDistanceInterval(speedMetersPerSec: number | null): number {
  const speed = speedMetersPerSec ?? 0;
  if (speed <= 1) return 5;
  if (speed <= 4) return 10;
  return 15;
}

export function useLocationTracking(): LocationTrackingResult {
  const [location, setLocation] = useState<UserCoordinates | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [speed, setSpeed] = useState<number | null>(null);
  const [distanceInterval, setDistanceInterval] = useState<number>(5);
  const [isTracking, setIsTracking] = useState(false);
  const [isGpsEnabled, setIsGpsEnabled] = useState<boolean | null>(null);
  const [permissionStatus, setPermissionStatus] =
    useState<LocationPermissionState>('undetermined');
  const [error, setError] = useState<string | null>(null);

  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const intervalRef = useRef<number>(5);
  const mountedRef = useRef(true);

  const cleanupSubscription = useCallback(() => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove();
      subscriptionRef.current = null;
    }
  }, []);

  const stopTracking = useCallback(() => {
    cleanupSubscription();
    if (mountedRef.current) {
      setIsTracking(false);
    }
  }, [cleanupSubscription]);

  const startWatchWithInterval = useCallback(
    async (nextInterval: number) => {
      cleanupSubscription();
      intervalRef.current = nextInterval;
      if (mountedRef.current) {
        setDistanceInterval(nextInterval);
      }

      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: nextInterval,
          timeInterval: 3000,
        },
        (pos) => {
          if (!mountedRef.current) return;
          const nextCoords: UserCoordinates = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          };
          const currentSpeed =
            typeof pos.coords.speed === 'number' && pos.coords.speed >= 0
              ? pos.coords.speed
              : 0;
          setLocation(nextCoords);
          setAccuracy(pos.coords.accuracy ?? null);
          setSpeed(currentSpeed);
          setError(null);

          const adaptive = getAdaptiveDistanceInterval(currentSpeed);
          if (adaptive !== intervalRef.current) {
            void startWatchWithInterval(adaptive).catch(() => {
              // Abaikan jika gagal memperbarui interval saat transisi
            });
          }
        }
      );

      if (!mountedRef.current) {
        sub.remove();
        return;
      }
      subscriptionRef.current = sub;
    },
    [cleanupSubscription]
  );

  const verifyPermissionAndService = useCallback(async (): Promise<boolean> => {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (mountedRef.current) {
      setIsGpsEnabled(servicesEnabled);
    }
    if (!servicesEnabled) {
      if (mountedRef.current) {
        setError('Layanan GPS perangkat nonaktif. Aktifkan GPS untuk melacak lokasi.');
      }
      return false;
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (mountedRef.current) {
      setPermissionStatus(status === 'granted' ? 'granted' : 'denied');
    }

    if (status !== 'granted') {
      if (mountedRef.current) {
        setError('Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan perangkat.');
      }
      return false;
    }

    return true;
  }, []);

  const startTracking = useCallback(async (): Promise<boolean> => {
    try {
      setError(null);
      const ok = await verifyPermissionAndService();
      if (!ok) {
        return false;
      }

      const initial = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (mountedRef.current) {
        setLocation({
          latitude: initial.coords.latitude,
          longitude: initial.coords.longitude,
        });
        setAccuracy(initial.coords.accuracy ?? null);
        setSpeed(initial.coords.speed ?? 0);
        setIsTracking(true);
      }

      const initialInterval = getAdaptiveDistanceInterval(initial.coords.speed ?? 0);
      await startWatchWithInterval(initialInterval);
      return true;
    } catch (err) {
      if (mountedRef.current) {
        setError(
          err instanceof Error
            ? `Gagal memulai pelacakan GPS: ${err.message}`
            : 'Gagal mengakses GPS perangkat.'
        );
        setIsTracking(false);
      }
      return false;
    }
  }, [startWatchWithInterval, verifyPermissionAndService]);

  const refreshOnce = useCallback(async (): Promise<UserCoordinates | null> => {
    try {
      setError(null);
      const ok = await verifyPermissionAndService();
      if (!ok) return null;

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const coords: UserCoordinates = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      };
      if (mountedRef.current) {
        setLocation(coords);
        setAccuracy(pos.coords.accuracy ?? null);
        setSpeed(pos.coords.speed ?? 0);
      }
      return coords;
    } catch (err) {
      if (mountedRef.current) {
        setError(
          err instanceof Error
            ? `Gagal membaca posisi GPS: ${err.message}`
            : 'Gagal mendapatkan koordinat GPS.'
        );
      }
      return null;
    }
  }, [verifyPermissionAndService]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupSubscription();
    };
  }, [cleanupSubscription]);

  return {
    location,
    accuracy,
    speed,
    distanceInterval,
    isTracking,
    isGpsEnabled,
    permissionStatus,
    error,
    startTracking,
    stopTracking,
    refreshOnce,
  };
}
