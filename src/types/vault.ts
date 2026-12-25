import type { CreateReportInput } from './report';

export interface VaultPhotoItem {
  id: string;
  filename: string;
  local_uri: string;
  coords: string;
  accuracy_meters: number | null;
  timestamp: string;
  size_bytes: number;
  size_mb: number;
  synced: boolean;
  remote_url?: string | null;
  report_id?: string | null;
}

export type QueueItemStatus = 'pending' | 'syncing' | 'failed';

export interface OfflineQueueItem {
  client_local_id: string;
  payload: CreateReportInput;
  photo_item?: VaultPhotoItem;
  created_at: string;
  retry_count: number;
  last_error?: string;
  status: QueueItemStatus;
}
