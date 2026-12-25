import { useMemo } from 'react';
import { DEFAULT_MALANG_CENTER } from '../data/mockReports';
import type { UserCoordinates } from '../services/reportStream';
import { useReportStore } from '../store/useReportStore';
import type { GeofenceAlert } from '../types/zone';
import { haversineDistance, isInsideGeofence } from '../utils/spatial';

const WARNING_BUFFER_METERS = 250;

export function useGeofencing(userLocation: UserCoordinates | null): {
  alerts: GeofenceAlert[];
  primaryAlert: GeofenceAlert | null;
} {
  const hazardZones = useReportStore((s) => s.hazardZones);

  const alerts = useMemo<GeofenceAlert[]>(() => {
    const coords = userLocation ?? {
      latitude: DEFAULT_MALANG_CENTER.latitude,
      longitude: DEFAULT_MALANG_CENTER.longitude,
    };

    return hazardZones
      .filter((zone) => zone.is_active)
      .map((zone) => {
        const distance_meters = haversineDistance(
          coords.latitude,
          coords.longitude,
          zone.latitude,
          zone.longitude
        );
        const is_inside = isInsideGeofence(
          coords.latitude,
          coords.longitude,
          zone.latitude,
          zone.longitude,
          zone.radius_meters
        );
        return { zone, distance_meters, is_inside };
      })
      .filter(
        (alert) =>
          alert.is_inside ||
          alert.distance_meters <= alert.zone.radius_meters + WARNING_BUFFER_METERS
      )
      .sort((a, b) => a.distance_meters - b.distance_meters);
  }, [hazardZones, userLocation]);

  const primaryAlert = alerts[0] ?? null;
  return { alerts, primaryAlert };
}
