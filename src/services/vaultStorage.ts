import { Directory, File, Paths } from 'expo-file-system';
import type { OfflineQueueItem, VaultPhotoItem } from '../types/vault';

const VAULT_DIR_NAME = 'vault';
const PHOTOS_DIR_NAME = 'photos';
const QUEUE_FILE_NAME = 'queue.json';
const PHOTOS_META_FILE_NAME = 'photos.json';

function getVaultDirectory(): Directory {
  return new Directory(Paths.document, VAULT_DIR_NAME);
}

function getPhotosDirectory(): Directory {
  return new Directory(Paths.document, VAULT_DIR_NAME, PHOTOS_DIR_NAME);
}

function getQueueFile(): File {
  return new File(Paths.document, VAULT_DIR_NAME, QUEUE_FILE_NAME);
}

function getPhotosMetaFile(): File {
  return new File(Paths.document, VAULT_DIR_NAME, PHOTOS_META_FILE_NAME);
}

/**
 * Memastikan direktori vault/photos/ tersedia di Scoped Storage aplikasi.
 */
export function ensureVaultDirectories(): void {
  const vaultDir = getVaultDirectory();
  if (!vaultDir.exists) {
    vaultDir.create({ intermediates: true, idempotent: true });
  }
  const photosDir = getPhotosDirectory();
  if (!photosDir.exists) {
    photosDir.create({ intermediates: true, idempotent: true });
  }
}

export interface SavedVaultPhotoResult {
  localUri: string;
  sizeBytes: number;
  sizeMb: number;
}

/**
 * Menyalin foto hasil tangkapan (ber-watermark) ke vault/photos/<filename>.
 */
export async function savePhotoToVault(
  sourceUri: string,
  filename: string
): Promise<SavedVaultPhotoResult> {
  ensureVaultDirectories();
  const sourceFile = new File(sourceUri);
  const destinationFile = new File(getPhotosDirectory(), filename);

  if (destinationFile.exists) {
    destinationFile.delete();
  }

  sourceFile.copy(destinationFile);
  const info = destinationFile.info();
  const sizeBytes = info.exists && typeof info.size === 'number' ? info.size : 0;
  const sizeMb = Math.max(0.01, Math.round((sizeBytes / (1024 * 1024)) * 100) / 100);

  return {
    localUri: destinationFile.uri,
    sizeBytes,
    sizeMb,
  };
}

/**
 * Membaca file lokal menjadi ArrayBuffer untuk diunggah ke Supabase Storage.
 */
export async function readPhotoBytes(localUri: string): Promise<Uint8Array> {
  const file = new File(localUri);
  if (!file.exists) {
    throw new Error('Berkas foto lokal tidak ditemukan di Vault.');
  }
  return file.bytes();
}

/**
 * Menghapus berkas foto dari vault/photos/.
 */
export function deletePhotoFromVault(localUri: string): void {
  try {
    const file = new File(localUri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Abaikan jika berkas sudah terhapus
  }
}

export interface VaultMetadataSnapshot {
  photos: VaultPhotoItem[];
  queue: OfflineQueueItem[];
}

export async function loadVaultMetadata(): Promise<VaultMetadataSnapshot> {
  ensureVaultDirectories();

  let photos: VaultPhotoItem[] = [];
  let queue: OfflineQueueItem[] = [];

  try {
    const photosFile = getPhotosMetaFile();
    if (photosFile.exists) {
      const raw = await photosFile.text();
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        photos = parsed as VaultPhotoItem[];
      }
    }
  } catch {
    photos = [];
  }

  try {
    const queueFile = getQueueFile();
    if (queueFile.exists) {
      const raw = await queueFile.text();
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        queue = parsed as OfflineQueueItem[];
      }
    }
  } catch {
    queue = [];
  }

  return { photos, queue };
}

export function saveVaultPhotosMetadata(photos: VaultPhotoItem[]): void {
  ensureVaultDirectories();
  const photosFile = getPhotosMetaFile();
  if (!photosFile.exists) {
    photosFile.create({ intermediates: true, overwrite: true });
  }
  photosFile.write(JSON.stringify(photos));
}

export function saveOfflineQueue(queue: OfflineQueueItem[]): void {
  ensureVaultDirectories();
  const queueFile = getQueueFile();
  if (!queueFile.exists) {
    queueFile.create({ intermediates: true, overwrite: true });
  }
  queueFile.write(JSON.stringify(queue));
}
