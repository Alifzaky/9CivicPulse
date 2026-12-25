import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { syncOfflineQueue } from '../services/reportService';
import {
  deletePhotoFromVault,
  saveVaultPhotosMetadata,
} from '../services/vaultStorage';
import { useAuthStore } from '../store/useAuthStore';
import { useVaultStore } from '../store/useVaultStore';
import { radii, spacing } from '../theme/tokens';
import type { VaultPhotoItem } from '../types/vault';

const VAULT_CAPACITY_MB = 250;
type VaultFilter = 'semua' | 'menunggu' | 'tersinkron';

export function VaultScreen() {
  const { colors } = useAppTheme();
  const [filter, setFilter] = useState<VaultFilter>('semua');
  const [feedback, setFeedback] = useState<string | null>(null);

  const photos = useVaultStore((s) => s.photos);
  const queue = useVaultStore((s) => s.queue);
  const isSyncing = useVaultStore((s) => s.isSyncing);
  const storageError = useVaultStore((s) => s.storageError);
  const removePhoto = useVaultStore((s) => s.removePhoto);
  const user = useAuthStore((s) => s.user);

  const pendingCount = useMemo(
    () => photos.filter((p) => !p.synced).length,
    [photos]
  );
  const syncedCount = photos.length - pendingCount;
  const usedMb = useMemo(
    () => photos.reduce((sum, p) => sum + p.size_mb, 0),
    [photos]
  );

  const visiblePhotos = useMemo(() => {
    if (filter === 'menunggu') return photos.filter((p) => !p.synced);
    if (filter === 'tersinkron') return photos.filter((p) => p.synced);
    return photos;
  }, [filter, photos]);

  const handleSyncAll = async () => {
    if (user?.is_demo) {
      setFeedback(
        'Mode Demo aktif. Masuk dengan akun Supabase untuk menyinkronkan ke server.'
      );
      return;
    }
    const result = await syncOfflineQueue();
    if (result.syncedCount > 0) {
      setFeedback(`${result.syncedCount} laporan berhasil disinkronkan.`);
    } else if (result.failedCount > 0) {
      const firstFailure = useVaultStore
        .getState()
        .queue.find((item) => item.status === 'failed' && item.last_error)
        ?.last_error;
      setFeedback(
        `${result.failedCount} laporan gagal disinkronkan.${
          firstFailure ? ` Penyebab: ${firstFailure}` : ''
        }`
      );
    } else {
      setFeedback('Tidak ada antrean yang perlu disinkronkan.');
    }
  };

  const handleDeletePhoto = (photo: VaultPhotoItem) => {
    Alert.alert(
      'Hapus berkas?',
      `${photo.filename} akan dihapus dari Vault lokal perangkat ini.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            deletePhotoFromVault(photo.local_uri);
            removePhoto(photo.id);
            saveVaultPhotosMetadata(useVaultStore.getState().photos);
            setFeedback(`${photo.filename} dihapus dari Vault.`);
          },
        },
      ]
    );
  };

  const usagePct = Math.min(100, (usedMb / VAULT_CAPACITY_MB) * 100);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.backgroundPrimary }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <View
          style={[
            styles.headerIcon,
            {
              borderColor: colors.brandBorder,
              backgroundColor: colors.brandSoft,
            },
          ]}
        >
          <Ionicons name="server-outline" size={22} color={colors.brandPrimary} />
        </View>
        <View style={styles.headerTitles}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Vault Lokal
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Arsip foto bukti & antrean offline
          </Text>
        </View>
        <Pressable
          onPress={() => void handleSyncAll()}
          disabled={isSyncing}
          accessibilityLabel="Sinkronkan Semua"
          style={[
            styles.syncBtn,
            {
              borderColor: colors.brandBorder,
              backgroundColor: colors.surfaceCard,
            },
          ]}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color={colors.brandPrimary} />
          ) : (
            <Ionicons name="sync-outline" size={20} color={colors.brandPrimary} />
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.summaryCard,
            {
              borderColor: colors.border,
              backgroundColor: colors.surfaceCard,
            },
          ]}
        >
          <View style={styles.summaryTop}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textBody }]}>
                Penyimpanan Lokal Terpakai
              </Text>
              <View
                style={[
                  styles.localBadge,
                  {
                    backgroundColor: colors.brandSoft,
                    borderColor: colors.brandBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.localBadgeText,
                    { color: colors.brandChipText },
                  ]}
                >
                  LOKAL
                </Text>
              </View>
            </View>
            <Text style={[styles.usageValue, { color: colors.textPrimary }]}>
              {usedMb.toFixed(2)}{' '}
              <Text style={[styles.usageLimit, { color: colors.textSecondary }]}>
                / {VAULT_CAPACITY_MB} MB
              </Text>
            </Text>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: colors.progressTrack },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${usagePct}%`,
                    backgroundColor: colors.brandPrimary,
                  },
                ]}
              />
            </View>
          </View>

          <View
            style={[
              styles.summaryStats,
              {
                borderTopColor: colors.border,
                backgroundColor: colors.surfaceElevated,
              },
            ]}
          >
            <View style={styles.summaryStatCell}>
              <Ionicons name="checkmark" size={16} color={colors.verifiedText} />
              <Text
                style={[styles.syncedStatText, { color: colors.verifiedText }]}
              >
                {syncedCount} Tersinkron
              </Text>
            </View>
            <View
              style={[
                styles.summaryStatCell,
                styles.statDivider,
                { borderLeftColor: colors.border },
              ]}
            >
              <Ionicons name="time-outline" size={16} color={colors.pendingText} />
              <Text
                style={[styles.pendingStatText, { color: colors.pendingText }]}
              >
                {pendingCount + queue.length} Menunggu
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.filterGroup,
            {
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
            },
          ]}
        >
          {(
            [
              ['semua', 'Semua'],
              ['menunggu', 'Menunggu Koneksi'],
              ['tersinkron', 'Tersinkron'],
            ] as const
          ).map(([key, label]) => {
            const active = filter === key;
            return (
              <Pressable
                key={key}
                onPress={() => setFilter(key)}
                style={[
                  styles.filterBtn,
                  active && {
                    backgroundColor: colors.brandChipBg,
                    borderWidth: 1,
                    borderColor: colors.brandChipBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    {
                      color: active
                        ? colors.brandChipText
                        : colors.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {(feedback || storageError) && (
          <View
            style={[
              styles.statusBox,
              {
                borderColor: colors.brandBorder,
                backgroundColor: colors.surfaceCard,
              },
            ]}
          >
            <Text
              style={[styles.statusBoxText, { color: colors.brandChipText }]}
            >
              {storageError ?? feedback}
            </Text>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Bukti Tersimpan
          </Text>
          <View
            style={[
              styles.countBadge,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceCard,
              },
            ]}
          >
            <Text
              style={[styles.countBadgeText, { color: colors.textSecondary }]}
            >
              {visiblePhotos.length} berkas
            </Text>
          </View>
        </View>

        {visiblePhotos.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceCard,
              },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Belum ada foto bukti tersimpan untuk status ini.
            </Text>
          </View>
        ) : (
          <View style={styles.photoGrid}>
            {visiblePhotos.map((photo) => (
              <View
                key={photo.id}
                style={[
                  styles.photoCard,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceCard,
                  },
                ]}
              >
                <View
                  style={[
                    styles.photoWrap,
                    { backgroundColor: colors.surfaceElevated },
                  ]}
                >
                  <Image
                    source={{ uri: photo.local_uri }}
                    style={styles.photoImg}
                  />
                  <View style={styles.photoCoordsBar}>
                    <Ionicons name="location" size={10} color="#8EDAFB" />
                    <Text style={styles.photoCoordsText} numberOfLines={1}>
                      {photo.coords}
                    </Text>
                  </View>
                </View>

                <View style={styles.photoMeta}>
                  <Text
                    style={[styles.photoName, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {photo.filename}
                  </Text>
                  <Text
                    style={[styles.photoDate, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {photo.timestamp}
                  </Text>
                  <Text style={[styles.photoSize, { color: colors.textBody }]}>
                    {photo.size_mb.toFixed(2)} MB
                  </Text>
                </View>

                <View
                  style={[styles.photoFooter, { borderTopColor: colors.border }]}
                >
                  <View
                    style={[
                      styles.syncBadge,
                      photo.synced
                        ? {
                            backgroundColor: colors.verifiedBg,
                            borderColor: 'rgba(34, 197, 94, 0.3)',
                          }
                        : {
                            backgroundColor: colors.pendingBg,
                            borderColor: 'rgba(245, 158, 11, 0.3)',
                          },
                    ]}
                  >
                    <Text
                      style={[
                        styles.syncBadgeText,
                        {
                          color: photo.synced
                            ? colors.verifiedText
                            : colors.pendingText,
                        },
                      ]}
                    >
                      {photo.synced ? 'Tersinkron' : 'Menunggu'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => handleDeletePhoto(photo)}
                    accessibilityLabel={`Hapus ${photo.filename}`}
                    style={styles.deleteBtn}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {queue.length > 0 && (
          <View style={styles.queueSection}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Antrean Laporan Offline ({queue.length})
            </Text>
            {queue.map((item) => (
              <View
                key={item.client_local_id}
                style={[
                  styles.queueCard,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceCard,
                  },
                ]}
              >
                <View style={styles.queueInfo}>
                  <Text
                    style={[styles.queueTitle, { color: colors.textPrimary }]}
                  >
                    {item.payload.title}
                  </Text>
                  <Text
                    style={[styles.queueSub, { color: colors.textSecondary }]}
                  >
                    {item.payload.address}
                  </Text>
                </View>
                <View
                  style={[
                    styles.syncBadgeWait,
                    { backgroundColor: colors.pendingBg },
                  ]}
                >
                  <Text
                    style={[styles.syncBadgeText, { color: colors.pendingText }]}
                  >
                    {item.status === 'failed' ? 'Gagal · Retry' : 'Menunggu'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <View
          style={[
            styles.scopedNote,
            {
              borderColor: colors.brandBorder,
              backgroundColor: colors.scopedBg,
            },
          ]}
        >
          <Ionicons
            name="shield-checkmark-outline"
            size={16}
            color={colors.brandPrimary}
          />
          <Text style={[styles.scopedNoteText, { color: colors.scopedText }]}>
            Berkas disimpan aman di ruang aplikasi (Scoped Storage).
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
  },
  syncBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  summaryCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  summaryTop: {
    padding: spacing.lg,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  localBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  localBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  usageValue: {
    fontSize: 22,
    fontWeight: '700',
  },
  usageLimit: {
    fontSize: 13,
    fontWeight: '500',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  summaryStats: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  summaryStatCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  statDivider: {
    borderLeftWidth: 1,
  },
  syncedStatText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pendingStatText: {
    fontSize: 13,
    fontWeight: '600',
  },
  filterGroup: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 4,
  },
  filterBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusBox: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  statusBoxText: {
    fontSize: 13,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  countBadgeText: {
    fontSize: 12,
  },
  emptyCard: {
    padding: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  emptyText: {
    fontSize: 13,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoCard: {
    width: '48.5%',
    borderRadius: radii.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photoWrap: {
    height: 96,
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  photoCoordsBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    backgroundColor: 'rgba(8, 13, 23, 0.88)',
  },
  photoCoordsText: {
    flex: 1,
    fontSize: 10,
    color: '#F8FAFC',
  },
  photoMeta: {
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 2,
  },
  photoName: {
    fontSize: 12,
    fontWeight: '600',
  },
  photoDate: {
    fontSize: 11,
  },
  photoSize: {
    fontSize: 11,
    fontWeight: '500',
  },
  photoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginTop: 6,
    borderTopWidth: 1,
  },
  syncBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  syncBadgeWait: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  syncBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  deleteBtn: {
    padding: 6,
  },
  queueSection: {
    gap: spacing.sm,
  },
  queueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  queueInfo: {
    flex: 1,
    gap: 2,
  },
  queueTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  queueSub: {
    fontSize: 12,
  },
  scopedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  scopedNoteText: {
    flex: 1,
    fontSize: 12,
  },
});
