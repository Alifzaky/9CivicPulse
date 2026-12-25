import {
  formatDistance,
  haversineDistance,
  isInsideGeofence,
  normalizeCoordinates,
  normalizePositiveNumber,
} from '../utils/spatial';

describe('spatial utils (Week 9 contracts)', () => {
  it('menghitung jarak Haversine 0 meter untuk titik yang sama', () => {
    expect(haversineDistance(-7.9524, 112.6143, -7.9524, 112.6143)).toBe(0);
  });

  it('menghitung jarak garis lurus yang akurat di Kota Malang', () => {
    // Jl. Soekarno-Hatta (-7.9467, 112.6156) ke Dinoyo (-7.9408, 112.6091) ~ 970m
    const dist = haversineDistance(-7.9467, 112.6156, -7.9408, 112.6091);
    expect(dist).toBeGreaterThan(850);
    expect(dist).toBeLessThan(1100);
  });

  it('memformat jarak ke m dan km dalam Bahasa Indonesia', () => {
    expect(formatDistance(420)).toBe('420 m');
    expect(formatDistance(999)).toBe('999 m');
    expect(formatDistance(1250)).toBe('1,3 km');
    expect(formatDistance(-10)).toBe('0 m');
  });

  it('mendeteksi geofence dengan radius yang tepat', () => {
    const inside = isInsideGeofence(-7.9408, 112.6091, -7.941, 112.6092, 300);
    const outside = isInsideGeofence(-7.9822, 112.6345, -7.9408, 112.6091, 300);
    expect(inside).toBe(true);
    expect(outside).toBe(false);
  });

  it('menormalisasi koordinat numerik dan menolak koordinat yang tidak valid', () => {
    expect(normalizeCoordinates('-7.9524', '112.6143')).toEqual({
      latitude: -7.9524,
      longitude: 112.6143,
    });
    expect(normalizeCoordinates(null, 112.6143)).toBeNull();
    expect(normalizeCoordinates(Number.NaN, 112.6143)).toBeNull();
    expect(normalizeCoordinates(91, 112.6143)).toBeNull();
    expect(normalizeCoordinates(-7.9524, 181)).toBeNull();
  });

  it('hanya menerima radius positif dan finite', () => {
    expect(normalizePositiveNumber('350')).toBe(350);
    expect(normalizePositiveNumber(0)).toBeNull();
    expect(normalizePositiveNumber(Number.POSITIVE_INFINITY)).toBeNull();
  });
});
