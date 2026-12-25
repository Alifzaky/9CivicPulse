export type ReportCategory =
  | 'jalan_rusak'
  | 'lampu_jalan'
  | 'banjir'
  | 'fasilitas_umum';

export type ReportSeverity = 'rendah' | 'sedang' | 'tinggi' | 'kritis';

export type ReportStatus =
  | 'dilaporkan'
  | 'diverifikasi'
  | 'diproses'
  | 'selesai'
  | 'ditolak'
  | 'offline';

export type PersistedReportStatus = Exclude<ReportStatus, 'offline'>;

export const REPORT_STATUS_TRANSITIONS: Record<
  PersistedReportStatus,
  readonly PersistedReportStatus[]
> = {
  dilaporkan: ['diverifikasi', 'ditolak'],
  diverifikasi: ['diproses', 'ditolak'],
  diproses: ['selesai', 'ditolak'],
  selesai: [],
  ditolak: [],
};

export interface ReportStatusLog {
  report_id: string;
  changed_by: string;
  old_status: PersistedReportStatus;
  new_status: PersistedReportStatus;
  comment: string | null;
  created_at: string;
}

export interface Report {
  id: string;
  client_local_id?: string;
  title: string;
  description: string;
  category: ReportCategory;
  severity: ReportSeverity;
  status: ReportStatus;
  latitude: number;
  longitude: number;
  address: string;
  photo_url?: string | null;
  local_photo_uri?: string | null;
  watermarked_coords?: string | null;
  confirmations_count: number;
  user_id?: string | null;
  created_at: string;
  updated_at?: string;
  is_synced: boolean;
  is_draft?: boolean;
}

export interface CreateReportInput {
  title: string;
  description: string;
  category: ReportCategory;
  severity: ReportSeverity;
  latitude: number;
  longitude: number;
  address: string;
  local_photo_uri?: string | null;
  watermarked_coords?: string | null;
  is_draft?: boolean;
}

export interface ReportFilter {
  query: string;
  category: ReportCategory | 'semua';
  status: ReportStatus | 'semua';
  highRiskOnly: boolean;
  sortBy: 'terdekat' | 'terbaru';
}
