import type { ReportCategory, ReportSeverity, ReportStatus } from '../types/report';

export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  backgroundPrimary: string;
  surfaceCard: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textBody: string;
  brandPrimary: string;
  onBrand: string;
  brandSoft: string;
  brandBorder: string;
  brandChipBg: string;
  brandChipBorder: string;
  brandChipText: string;
  headerBg: string;
  overlayBg: string;
  overlayBorder: string;

  // Categories
  jalanRusak: string;
  lampuJalan: string;
  banjir: string;
  fasilitasUmum: string;

  // Status & Alerts
  danger: string;
  dangerBg: string;
  dangerText: string;
  verified: string;
  verifiedBg: string;
  verifiedText: string;
  pending: string;
  pendingBg: string;
  pendingText: string;
  reported: string;
  processing: string;
  skeletonBase: string;
  skeletonHighlight: string;
  distanceBg: string;
  distanceText: string;
  scopedBg: string;
  scopedText: string;
  progressTrack: string;
}

export const darkColors: ThemeColors = {
  backgroundPrimary: '#0B1120',
  surfaceCard: '#131C31',
  surfaceElevated: '#1A2642',
  border: '#26334D',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textBody: '#D2DDED',
  brandPrimary: '#38BDF8',
  onBrand: '#0B1120',
  brandSoft: 'rgba(56, 189, 248, 0.14)',
  brandBorder: 'rgba(56, 189, 248, 0.35)',
  brandChipBg: '#153952',
  brandChipBorder: 'rgba(56, 189, 248, 0.6)',
  brandChipText: '#C3EDFF',
  headerBg: '#0D1627',
  overlayBg: 'rgba(11, 17, 32, 0.9)',
  overlayBorder: '#35465C',

  // Categories
  jalanRusak: '#F97316',
  lampuJalan: '#FACC15',
  banjir: '#0EA5E9',
  fasilitasUmum: '#A78BFA',

  // Status & Alerts
  danger: '#EF4444',
  dangerBg: '#321D29',
  dangerText: '#FCA5A5',
  verified: '#22C55E',
  verifiedBg: 'rgba(34, 197, 94, 0.14)',
  verifiedText: '#9DEEB6',
  pending: '#F59E0B',
  pendingBg: '#2B241D',
  pendingText: '#FCD58A',
  reported: '#7DD3FC',
  processing: '#C4B5FD',
  skeletonBase: '#1E293B',
  skeletonHighlight: '#334155',
  distanceBg: '#10263B',
  distanceText: '#BBE9FF',
  scopedBg: '#102035',
  scopedText: '#C5D8EB',
  progressTrack: '#263751',
};

export const lightColors: ThemeColors = {
  backgroundPrimary: '#F8FAFC',
  surfaceCard: '#FFFFFF',
  surfaceElevated: '#F1F5F9',
  border: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textBody: '#334155',
  brandPrimary: '#0284C7',
  onBrand: '#FFFFFF',
  brandSoft: 'rgba(2, 132, 199, 0.1)',
  brandBorder: 'rgba(2, 132, 199, 0.35)',
  brandChipBg: '#E0F2FE',
  brandChipBorder: 'rgba(2, 132, 199, 0.55)',
  brandChipText: '#0369A1',
  headerBg: '#FFFFFF',
  overlayBg: 'rgba(255, 255, 255, 0.94)',
  overlayBorder: '#CBD5E1',

  // Categories
  jalanRusak: '#EA580C',
  lampuJalan: '#CA8A04',
  banjir: '#0284C7',
  fasilitasUmum: '#7C3AED',

  // Status & Alerts
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  dangerText: '#B91C1C',
  verified: '#16A34A',
  verifiedBg: 'rgba(22, 163, 74, 0.12)',
  verifiedText: '#15803D',
  pending: '#D97706',
  pendingBg: '#FFFBEB',
  pendingText: '#B45309',
  reported: '#0284C7',
  processing: '#7C3AED',
  skeletonBase: '#E2E8F0',
  skeletonHighlight: '#F1F5F9',
  distanceBg: '#E0F2FE',
  distanceText: '#0369A1',
  scopedBg: '#EFF6FF',
  scopedText: '#1E3A8A',
  progressTrack: '#E2E8F0',
};

export function getThemeColors(mode: ThemeMode): ThemeColors {
  return mode === 'light' ? lightColors : darkColors;
}

/**
 * Alias default (Dark Mode) untuk kompatibilitas mundur.
 */
export const colors = darkColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const typography = {
  heading: { fontSize: 24, fontWeight: '700' as const, lineHeight: 30 },
  sectionTitle: { fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
  cardTitle: { fontSize: 15, fontWeight: '600' as const, lineHeight: 20 },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  badge: { fontSize: 11, fontWeight: '600' as const, lineHeight: 14 },
} as const;

export const CATEGORY_META: Record<
  ReportCategory,
  { label: string; shortLabel: string; color: string; iconName: string }
> = {
  jalan_rusak: {
    label: 'Jalan Rusak',
    shortLabel: 'Jalan Rusak',
    color: darkColors.jalanRusak,
    iconName: 'alert-octagon',
  },
  lampu_jalan: {
    label: 'Lampu Jalan',
    shortLabel: 'Lampu Jalan',
    color: darkColors.lampuJalan,
    iconName: 'bulb',
  },
  banjir: {
    label: 'Banjir / Genangan',
    shortLabel: 'Banjir',
    color: darkColors.banjir,
    iconName: 'water',
  },
  fasilitas_umum: {
    label: 'Fasilitas Umum',
    shortLabel: 'Fasilitas Umum',
    color: darkColors.fasilitasUmum,
    iconName: 'business',
  },
};

export function getCategoryMeta(palette: ThemeColors): Record<
  ReportCategory,
  { label: string; shortLabel: string; color: string; iconName: string }
> {
  return {
    jalan_rusak: {
      label: 'Jalan Rusak',
      shortLabel: 'Jalan Rusak',
      color: palette.jalanRusak,
      iconName: 'alert-octagon',
    },
    lampu_jalan: {
      label: 'Lampu Jalan',
      shortLabel: 'Lampu Jalan',
      color: palette.lampuJalan,
      iconName: 'bulb',
    },
    banjir: {
      label: 'Banjir / Genangan',
      shortLabel: 'Banjir',
      color: palette.banjir,
      iconName: 'water',
    },
    fasilitas_umum: {
      label: 'Fasilitas Umum',
      shortLabel: 'Fasilitas Umum',
      color: palette.fasilitasUmum,
      iconName: 'business',
    },
  };
}

export function getStatusMeta(palette: ThemeColors): Record<
  ReportStatus,
  { label: string; color: string; bgColor: string; borderColor: string }
> {
  return {
    dilaporkan: {
      label: 'Dilaporkan',
      color: palette.reported,
      bgColor: palette.brandSoft,
      borderColor: palette.brandBorder,
    },
    diverifikasi: {
      label: 'Diverifikasi',
      color: palette.verified,
      bgColor: palette.verifiedBg,
      borderColor: 'rgba(34, 197, 94, 0.35)',
    },
    diproses: {
      label: 'Diproses',
      color: palette.processing,
      bgColor: 'rgba(167, 139, 250, 0.14)',
      borderColor: 'rgba(167, 139, 250, 0.35)',
    },
    selesai: {
      label: 'Selesai',
      color: palette.verified,
      bgColor: palette.verifiedBg,
      borderColor: 'rgba(34, 197, 94, 0.35)',
    },
    ditolak: {
      label: 'Ditolak',
      color: palette.danger,
      bgColor: palette.dangerBg,
      borderColor: 'rgba(239, 68, 68, 0.35)',
    },
    offline: {
      label: 'Offline',
      color: palette.pending,
      bgColor: palette.pendingBg,
      borderColor: 'rgba(245, 158, 11, 0.38)',
    },
  };
}

export const STATUS_META = getStatusMeta(darkColors);

export function getSeverityMeta(palette: ThemeColors): Record<
  ReportSeverity,
  { label: string; color: string; rank: number }
> {
  return {
    rendah: { label: 'Rendah', color: palette.verifiedText, rank: 0 },
    sedang: { label: 'Sedang', color: palette.lampuJalan, rank: 1 },
    tinggi: { label: 'Tinggi', color: palette.jalanRusak, rank: 2 },
    kritis: { label: 'Kritis', color: palette.dangerText, rank: 3 },
  };
}

export const SEVERITY_META = getSeverityMeta(darkColors);
