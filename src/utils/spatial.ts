const EARTH_RADIUS_KM = 6371;
const DEG_TO_RAD = Math.PI / 180;

export interface GeographicCoordinate {
  latitude: number;
  longitude: number;
}

export function normalizeFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeCoordinates(
  latitude: unknown,
  longitude: unknown
): GeographicCoordinate | null {
  const normalizedLatitude = normalizeFiniteNumber(latitude);
  const normalizedLongitude = normalizeFiniteNumber(longitude);
  if (
    normalizedLatitude === null ||
    normalizedLongitude === null ||
    normalizedLatitude < -90 ||
    normalizedLatitude > 90 ||
    normalizedLongitude < -180 ||
    normalizedLongitude > 180
  ) {
    return null;
  }

  return {
    latitude: normalizedLatitude,
    longitude: normalizedLongitude,
  };
}

export function normalizePositiveNumber(value: unknown): number | null {
  const normalized = normalizeFiniteNumber(value);
  return normalized !== null && normalized > 0 ? normalized : null;
}

/**
 * Menghitung jarak garis lurus (Haversine) antara dua koordinat GPS dalam meter.
 * Mempertahankan kontrak Week 9 (Earth radius 6371 km).
 */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * DEG_TO_RAD) *
      Math.cos(lat2 * DEG_TO_RAD) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * 1000 * c;
}

/**
 * Memformat jarak dalam meter menjadi string m / km yang ramah pengguna (Bahasa Indonesia).
 */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) {
    return '0 m';
  }
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  const km = (meters / 1000).toFixed(1).replace('.', ',');
  return `${km} km`;
}

/**
 * Mengecek apakah koordinat pengguna berada di dalam radius geofence (dalam meter).
 */
export function isInsideGeofence(
  userLat: number,
  userLon: number,
  zoneLat: number,
  zoneLon: number,
  radiusMeters: number
): boolean {
  if (radiusMeters <= 0) {
    return false;
  }
  return haversineDistance(userLat, userLon, zoneLat, zoneLon) <= radiusMeters;
}
