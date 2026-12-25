import type { ReportCategory } from './report';

export type HazardRiskLevel = 'sedang' | 'tinggi' | 'kritis';

export interface HazardZone {
  id: string;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  risk_level: HazardRiskLevel;
  category: ReportCategory;
  is_active: boolean;
  created_at: string;
}

export interface GeofenceAlert {
  zone: HazardZone;
  distance_meters: number;
  is_inside: boolean;
}
