import { create } from 'zustand';
import type { OfflineQueueItem, VaultPhotoItem } from '../types/vault';

interface VaultState {
  photos: VaultPhotoItem[];
  queue: OfflineQueueItem[];
  isReady: boolean;
  isSyncing: boolean;
  storageError: string | null;

  setPhotos: (photos: VaultPhotoItem[]) => void;
  addPhoto: (photo: VaultPhotoItem) => void;
  markPhotoSynced: (id: string, remoteUrl?: string | null) => void;
  removePhoto: (id: string) => void;
  setQueue: (queue: OfflineQueueItem[]) => void;
  enqueueReport: (item: OfflineQueueItem) => void;
  removeFromQueue: (clientLocalId: string) => void;
  markQueueItemStatus: (
    clientLocalId: string,
    status: OfflineQueueItem['status'],
    lastError?: string
  ) => void;
  setReady: (ready: boolean) => void;
  setSyncing: (syncing: boolean) => void;
  setStorageError: (error: string | null) => void;
}

export const useVaultStore = create<VaultState>((set) => ({
  photos: [],
  queue: [],
  isReady: false,
  isSyncing: false,
  storageError: null,

  setPhotos: (photos) => set({ photos }),

  addPhoto: (photo) =>
    set((state) => ({
      photos: [photo, ...state.photos.filter((p) => p.id !== photo.id)],
    })),

  markPhotoSynced: (id, remoteUrl) =>
    set((state) => ({
      photos: state.photos.map((p) =>
        p.id === id
          ? { ...p, synced: true, remote_url: remoteUrl ?? p.remote_url }
          : p
      ),
    })),

  removePhoto: (id) =>
    set((state) => ({
      photos: state.photos.filter((p) => p.id !== id),
    })),

  setQueue: (queue) => set({ queue }),

  enqueueReport: (item) =>
    set((state) => ({
      queue: [
        item,
        ...state.queue.filter((q) => q.client_local_id !== item.client_local_id),
      ],
    })),

  removeFromQueue: (clientLocalId) =>
    set((state) => ({
      queue: state.queue.filter((q) => q.client_local_id !== clientLocalId),
    })),

  markQueueItemStatus: (clientLocalId, status, lastError) =>
    set((state) => ({
      queue: state.queue.map((q) =>
        q.client_local_id === clientLocalId
          ? {
              ...q,
              status,
              last_error: lastError,
              retry_count: status === 'failed' ? q.retry_count + 1 : q.retry_count,
            }
          : q
      ),
    })),

  setReady: (isReady) => set({ isReady }),
  setSyncing: (isSyncing) => set({ isSyncing }),
  setStorageError: (storageError) => set({ storageError }),
}));
