import { mockReports } from '../data/mockReports';
import { mockZones } from '../data/mockZones';
import { useAuthStore } from '../store/useAuthStore';
import { useReportStore } from '../store/useReportStore';
import { useVaultStore } from '../store/useVaultStore';
import { REPORT_STATUS_TRANSITIONS } from '../types/report';
import type {
  CreateReportInput,
  PersistedReportStatus,
  Report,
  ReportCategory,
  ReportSeverity,
  ReportStatusLog,
} from '../types/report';
import type { HazardZone } from '../types/zone';
import type { OfflineQueueItem } from '../types/vault';
import {
  normalizeFiniteNumber,
  normalizeCoordinates,
  normalizePositiveNumber,
} from '../utils/spatial';
import { getSupabaseClient, supabase } from './supabase';
import {
  readPhotoBytes,
  saveOfflineQueue,
  saveVaultPhotosMetadata,
} from './vaultStorage';

const REPORT_PHOTOS_BUCKET = 'report-photos';

interface SupabaseReportPayload {
  client_local_id: string;
  user_id: string;
  title: string;
  description: string;
  category: ReportCategory;
  severity: ReportSeverity;
  status: 'dilaporkan';
  latitude: number;
  longitude: number;
  address_label: string;
  photo_url: string | null;
  watermark_meta: { coords: string } | null;
  confirmations_count: number;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function isReportCategory(value: unknown): value is ReportCategory {
  return (
    value === 'jalan_rusak' ||
    value === 'lampu_jalan' ||
    value === 'banjir' ||
    value === 'fasilitas_umum'
  );
}

function isReportSeverity(value: unknown): value is ReportSeverity {
  return (
    value === 'rendah' ||
    value === 'sedang' ||
    value === 'tinggi' ||
    value === 'kritis'
  );
}

function isReportStatus(value: unknown): value is PersistedReportStatus {
  return (
    value === 'dilaporkan' ||
    value === 'diverifikasi' ||
    value === 'diproses' ||
    value === 'selesai' ||
    value === 'ditolak'
  );
}

function readWatermarkedCoordinates(value: unknown): string | null {
  if (typeof value === 'string') return value;
  const metadata = asRecord(value);
  return typeof metadata?.coords === 'string' ? metadata.coords : null;
}

function normalizeReportStatusLog(value: unknown): ReportStatusLog | null {
  const record = asRecord(value);
  if (
    !record ||
    typeof record.report_id !== 'string' ||
    typeof record.changed_by !== 'string' ||
    !isReportStatus(record.old_status) ||
    !isReportStatus(record.new_status) ||
    typeof record.created_at !== 'string'
  ) {
    return null;
  }

  return {
    report_id: record.report_id,
    changed_by: record.changed_by,
    old_status: record.old_status,
    new_status: record.new_status,
    comment: typeof record.comment === 'string' ? record.comment : null,
    created_at: record.created_at,
  };
}

export function normalizeReportRecord(value: unknown): Report | null {
  const record = asRecord(value);
  if (!record) return null;

  const coordinates = normalizeCoordinates(record.latitude, record.longitude);
  if (
    !coordinates ||
    typeof record.id !== 'string' ||
    typeof record.title !== 'string' ||
    typeof record.description !== 'string' ||
    !isReportCategory(record.category) ||
    !isReportSeverity(record.severity) ||
    !isReportStatus(record.status) ||
    typeof record.created_at !== 'string'
  ) {
    return null;
  }

  return {
    id: record.id,
    client_local_id:
      typeof record.client_local_id === 'string'
        ? record.client_local_id
        : undefined,
    title: record.title,
    description: record.description,
    category: record.category,
    severity: record.severity,
    status: record.status,
    ...coordinates,
    address: typeof record.address_label === 'string' ? record.address_label : '',
    photo_url: typeof record.photo_url === 'string' ? record.photo_url : null,
    watermarked_coords: readWatermarkedCoordinates(record.watermark_meta),
    confirmations_count:
      normalizeFiniteNumber(record.confirmations_count) ?? 0,
    user_id: typeof record.user_id === 'string' ? record.user_id : null,
    created_at: record.created_at,
    updated_at:
      typeof record.updated_at === 'string' ? record.updated_at : undefined,
    is_synced: true,
  };
}

export function normalizeHazardZoneRecord(value: unknown): HazardZone | null {
  const record = asRecord(value);
  if (!record) return null;

  const coordinates = normalizeCoordinates(
    record.latitude ?? record.center_lat,
    record.longitude ?? record.center_lng
  );
  const radius = normalizePositiveNumber(record.radius_meters);
  if (!coordinates || radius === null) return null;

  return {
    ...record,
    ...coordinates,
    radius_meters: radius,
  } as HazardZone;
}

export function mapReportToSupabasePayload(
  input: CreateReportInput,
  clientLocalId: string,
  userId: string,
  photoUrl: string | null
): SupabaseReportPayload {
  return {
    client_local_id: clientLocalId,
    user_id: userId,
    title: input.title,
    description: input.description,
    category: input.category,
    severity: input.severity,
    status: 'dilaporkan',
    latitude: input.latitude,
    longitude: input.longitude,
    address_label: input.address,
    photo_url: photoUrl,
    watermark_meta: input.watermarked_coords
      ? { coords: input.watermarked_coords }
      : null,
    confirmations_count: 0,
  };
}

class ReportStatusServiceError extends Error {}

function createReportStatusError(error: unknown, action: string): Error {
  const errorRecord = asRecord(error);
  const message =
    error instanceof Error
      ? error.message
      : typeof errorRecord?.message === 'string'
        ? errorRecord.message
        : 'Kesalahan tidak diketahui.';
  const errorCode =
    typeof errorRecord?.code === 'string' ? errorRecord.code : '';
  const normalizedMessage = message.toLowerCase();

  if (
    errorCode === '42501' ||
    normalizedMessage.includes('row-level security') ||
    normalizedMessage.includes('permission denied')
  ) {
    return new ReportStatusServiceError(
      `Tidak memiliki izin untuk ${action}. Pastikan role petugas dan kebijakan RLS sudah sesuai. Detail: ${message}`
    );
  }
  if (isConnectivityError(new Error(message))) {
    return new ReportStatusServiceError(
      `Koneksi gagal saat ${action}. Periksa jaringan lalu coba lagi. Detail: ${message}`
    );
  }
  return new ReportStatusServiceError(`Gagal ${action}: ${message}`);
}

export async function updateReportStatus(
  reportId: string,
  oldStatus: PersistedReportStatus,
  newStatus: PersistedReportStatus,
  comment?: string
): Promise<void> {
  const authUser = useAuthStore.getState().user;
  if (!authUser || authUser.is_demo) {
    throw new Error('Masuk dengan akun petugas untuk mengubah status laporan.');
  }
  if (authUser.role !== 'petugas') {
    throw new Error('Hanya akun petugas yang dapat mengubah status laporan.');
  }
  if (oldStatus === newStatus) {
    throw new Error('Status laporan sudah berada pada status tersebut.');
  }
  if (!REPORT_STATUS_TRANSITIONS[oldStatus].includes(newStatus)) {
    throw new Error('Perubahan status tidak sesuai dengan alur laporan.');
  }

  const client = getSupabaseClient();
  try {
    const { data, error } = await client
      .from('reports')
      .update({ status: newStatus })
      .eq('id', reportId)
      .eq('status', oldStatus)
      .select('id')
      .maybeSingle();

    if (error) {
      throw createReportStatusError(error, 'mengubah status laporan');
    }
    if (!data) {
      throw new ReportStatusServiceError(
        'Laporan tidak ditemukan atau statusnya sudah berubah. Muat ulang data lalu coba lagi.'
      );
    }

    const { error: logError } = await client.from('report_status_logs').insert({
      report_id: reportId,
      changed_by: authUser.id,
      old_status: oldStatus,
      new_status: newStatus,
      comment: comment?.trim() || null,
    });

    if (logError) {
      throw createReportStatusError(logError, 'menyimpan riwayat status');
    }
  } catch (error) {
    if (error instanceof ReportStatusServiceError) {
      throw error;
    }
    throw createReportStatusError(error, 'memperbarui status laporan');
  }
}

export async function fetchReportStatusLogs(
  reportId: string
): Promise<ReportStatusLog[]> {
  const client = getSupabaseClient();
  try {
    const { data, error } = await client
      .from('report_status_logs')
      .select('report_id, changed_by, old_status, new_status, comment, created_at')
      .eq('report_id', reportId)
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) {
      throw createReportStatusError(error, 'memuat riwayat status');
    }

    return (data ?? [])
      .map(normalizeReportStatusLog)
      .filter((log): log is ReportStatusLog => log !== null);
  } catch (requestError) {
    if (requestError instanceof ReportStatusServiceError) {
      throw requestError;
    }
    throw createReportStatusError(requestError, 'memuat riwayat status');
  }
}

function isConnectivityError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes('network') ||
    msg.includes('fetch') ||
    msg.includes('timeout') ||
    msg.includes('offline') ||
    msg.includes('connection')
  );
}

export async function fetchReportsWithFallback(): Promise<{
  reports: Report[];
  isOffline: boolean;
}> {
  if (!supabase) {
    return { reports: mockReports, isOffline: true };
  }

  try {
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    const normalized = (data ?? [])
      .map(normalizeReportRecord)
      .filter((item): item is Report => item !== null);

    return { reports: normalized, isOffline: false };
  } catch (err) {
    const cached = useReportStore.getState().reports;
    const fallback = cached.length > 0 ? cached : mockReports;
    if (isConnectivityError(err)) {
      return { reports: fallback, isOffline: true };
    }
    return { reports: fallback, isOffline: true };
  }
}

export async function fetchHazardZonesWithFallback(): Promise<HazardZone[]> {
  if (!supabase) {
    return mockZones;
  }

  try {
    const { data, error } = await supabase
      .from('hazard_zones')
      .select('*')
      .eq('is_active', true);

    if (error || !data) {
      return mockZones;
    }

    return data
      .map(normalizeHazardZoneRecord)
      .filter((zone): zone is HazardZone => zone !== null);
  } catch {
    return mockZones;
  }
}

export async function uploadReportPhoto(
  localUri: string,
  userId: string,
  filename: string
): Promise<string> {
  const client = getSupabaseClient();
  const bytes = await readPhotoBytes(localUri);
  const storagePath = `${userId}/${filename}`;

  const { error: uploadError } = await client.storage
    .from(REPORT_PHOTOS_BUCKET)
    .upload(storagePath, bytes, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah foto: ${uploadError.message}`);
  }

  const { data } = client.storage
    .from(REPORT_PHOTOS_BUCKET)
    .getPublicUrl(storagePath);

  return data.publicUrl;
}

export async function submitReportToServer(
  input: CreateReportInput,
  clientLocalId: string,
  userId: string,
  photoFilename?: string
): Promise<Report> {
  const client = getSupabaseClient();
  let photoUrl: string | null = null;

  if (input.local_photo_uri) {
    const targetName = photoFilename ?? `IMG_${clientLocalId}.jpg`;
    photoUrl = await uploadReportPhoto(input.local_photo_uri, userId, targetName);
  }

  const payload = mapReportToSupabasePayload(
    input,
    clientLocalId,
    userId,
    photoUrl
  );

  const { data, error } = await client
    .from('reports')
    .upsert(payload, { onConflict: 'client_local_id' })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Gagal menyimpan laporan ke server.');
  }

  const report = normalizeReportRecord(data);
  if (!report) {
    throw new Error('Data laporan dari server memiliki koordinat yang tidak valid.');
  }

  return {
    ...report,
    local_photo_uri: input.local_photo_uri ?? null,
    is_synced: true,
  };
}

export async function confirmReportOnServer(
  reportId: string,
  userId: string
): Promise<void> {
  if (!supabase) {
    return;
  }

  const { error } = await supabase.from('report_confirmations').insert({
    report_id: reportId,
    user_id: userId,
  });

  if (error && !error.message.toLowerCase().includes('duplicate')) {
    throw new Error(error.message);
  }
}

export async function syncOfflineQueue(): Promise<{
  syncedCount: number;
  failedCount: number;
}> {
  const vaultState = useVaultStore.getState();
  const authUser = useAuthStore.getState().user;

  if (!supabase || !authUser || authUser.is_demo || vaultState.isSyncing) {
    return { syncedCount: 0, failedCount: 0 };
  }

  const pendingItems: OfflineQueueItem[] = vaultState.queue.filter(
    (item) => item.status === 'pending' || item.status === 'failed'
  );

  if (pendingItems.length === 0) {
    return { syncedCount: 0, failedCount: 0 };
  }

  vaultState.setSyncing(true);
  let syncedCount = 0;
  let failedCount = 0;

  try {
    for (const item of pendingItems) {
      vaultState.markQueueItemStatus(item.client_local_id, 'syncing');
      try {
        const syncedReport = await submitReportToServer(
          item.payload,
          item.client_local_id,
          authUser.id,
          item.photo_item?.filename
        );
        useReportStore.getState().upsertReport(syncedReport);
        if (item.photo_item) {
          useVaultStore
            .getState()
            .markPhotoSynced(item.photo_item.id, syncedReport.photo_url);
        }
        useVaultStore.getState().removeFromQueue(item.client_local_id);
        syncedCount += 1;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Gagal menyinkronkan laporan.';
        useVaultStore
          .getState()
          .markQueueItemStatus(item.client_local_id, 'failed', message);
        failedCount += 1;
      }
    }

    const updatedVault = useVaultStore.getState();
    saveOfflineQueue(updatedVault.queue);
    saveVaultPhotosMetadata(updatedVault.photos);
  } finally {
    useVaultStore.getState().setSyncing(false);
  }

  return { syncedCount, failedCount };
}
