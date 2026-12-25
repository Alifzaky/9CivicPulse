import type { HazardZone } from '../types/zone';

export const mockZones: HazardZone[] = [
  {
    id: 'zone-dinoyo-banjir',
    name: 'Zona Rawan Genangan Dinoyo',
    description: 'Area rawan luapan drainase dan genangan saat curah hujan tinggi.',
    latitude: -7.9408,
    longitude: 112.6091,
    radius_meters: 350,
    risk_level: 'tinggi',
    category: 'banjir',
    is_active: true,
    created_at: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'zone-brantas-banjir',
    name: 'Zona Rawan Banjir Sungai Brantas',
    description: 'Bantaran Sungai Brantas dengan potensi luapan air kiriman.',
    latitude: -7.9822,
    longitude: 112.6345,
    radius_meters: 400,
    risk_level: 'kritis',
    category: 'banjir',
    is_active: true,
    created_at: '2026-12-01T00:00:00.000Z',
  },
];
