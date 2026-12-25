export interface WatermarkMetadata {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  timestampIso: string;
}

export function formatCoordinates(latitude: number, longitude: number): string {
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

export function formatIndonesianTimestamp(isoString: string): string {
  try {
    const date = new Date(isoString);
    const formatted = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
    return `${formatted} WIB`;
  } catch {
    return isoString;
  }
}

export function formatWatermarkLine(meta: WatermarkMetadata): string {
  const coords = formatCoordinates(meta.latitude, meta.longitude);
  const acc =
    meta.accuracyMeters !== null && Number.isFinite(meta.accuracyMeters)
      ? ` (±${Math.round(meta.accuracyMeters)}m)`
      : '';
  const time = formatIndonesianTimestamp(meta.timestampIso);
  return `GPS ${coords}${acc} • ${time}`;
}
