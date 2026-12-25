import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import {
  WatermarkCameraView,
  type CapturedWatermarkedPhoto,
} from '../components/WatermarkCameraView';
import { DEFAULT_MALANG_CENTER } from '../data/mockReports';
import { useAppTheme } from '../hooks/useAppTheme';
import { useLocationTracking } from '../hooks/useLocationTracking';
import { submitReportToServer } from '../services/reportService';
import { supabase } from '../services/supabase';
import {
  saveOfflineQueue,
  saveVaultPhotosMetadata,
} from '../services/vaultStorage';
import { useAuthStore } from '../store/useAuthStore';
import { useReportStore } from '../store/useReportStore';
import { useVaultStore } from '../store/useVaultStore';
import { radii, spacing } from '../theme/tokens';
import type {
  CreateReportInput,
  Report,
  ReportCategory,
  ReportSeverity,
} from '../types/report';
import type { OfflineQueueItem, VaultPhotoItem } from '../types/vault';
import { formatCoordinates, formatIndonesianTimestamp } from '../utils/watermark';

const CATEGORIES: ReportCategory[] = [
  'jalan_rusak',
  'lampu_jalan',
  'banjir',
  'fasilitas_umum',
];

const SEVERITIES: ReportSeverity[] = ['rendah', 'sedang', 'tinggi', 'kritis'];

export function CreateReportScreen() {
  const { colors, categoryMeta, severityMeta } = useAppTheme();
  const navigation = useNavigation();
  const { location, accuracy, refreshOnce, error: gpsError } =
    useLocationTracking();

  const [category, setCategory] = useState<ReportCategory>('jalan_rusak');
  const [severity, setSeverity] = useState<ReportSeverity>('sedang');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('Kota Malang, Jawa Timur');
  const [capturedPhoto, setCapturedPhoto] =
    useState<CapturedWatermarkedPhoto | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const user = useAuthStore((s) => s.user);
  const isOffline = useReportStore((s) => s.isOffline);
  const addReport = useReportStore((s) => s.addReport);
  const addPhoto = useVaultStore((s) => s.addPhoto);
  const enqueueReport = useVaultStore((s) => s.enqueueReport);

  const currentLat = location?.latitude ?? DEFAULT_MALANG_CENTER.latitude;
  const currentLng = location?.longitude ?? DEFAULT_MALANG_CENTER.longitude;

  const handlePhotoCaptured = useCallback((photo: CapturedWatermarkedPhoto) => {
    setCapturedPhoto(photo);
  }, []);

  const handleSave = async (asDraft: boolean) => {
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    if (!asDraft && (!trimmedTitle || !trimmedDesc)) {
      setFormError('Mohon isi judul laporan dan deskripsi kondisi terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const clientLocalId = `CP-${Date.now().toString(36).toUpperCase()}`;
    const nowIso = new Date().toISOString();
    const coordsLabel = formatCoordinates(currentLat, currentLng);

    let vaultPhoto: VaultPhotoItem | undefined;
    if (capturedPhoto) {
      vaultPhoto = {
        id: clientLocalId,
        filename: capturedPhoto.filename,
        local_uri: capturedPhoto.localUri,
        coords: capturedPhoto.coords,
        accuracy_meters: capturedPhoto.accuracyMeters,
        timestamp: formatIndonesianTimestamp(capturedPhoto.timestampIso),
        size_bytes: capturedPhoto.sizeBytes,
        size_mb: capturedPhoto.sizeMb,
        synced: false,
        report_id: clientLocalId,
      };
      addPhoto(vaultPhoto);
      saveVaultPhotosMetadata(useVaultStore.getState().photos);
    }

    const input: CreateReportInput = {
      title: trimmedTitle || 'Draf tanpa judul',
      description: trimmedDesc || 'Draf laporan tersimpan di Vault.',
      category,
      severity,
      latitude: currentLat,
      longitude: currentLng,
      address: address.trim() || 'Kota Malang, Jawa Timur',
      local_photo_uri: capturedPhoto?.localUri ?? null,
      watermarked_coords: coordsLabel,
      is_draft: asDraft,
    };

    const canSendToServer =
      !asDraft && !isOffline && Boolean(supabase) && Boolean(user) && !user?.is_demo;

    if (canSendToServer && user) {
      try {
        const synced = await submitReportToServer(
          input,
          clientLocalId,
          user.id,
          capturedPhoto?.filename
        );
        addReport(synced);
        if (vaultPhoto) {
          useVaultStore.getState().markPhotoSynced(vaultPhoto.id, synced.photo_url);
          saveVaultPhotosMetadata(useVaultStore.getState().photos);
        }
        setSubmitting(false);
        navigation.goBack();
        return;
      } catch {
        // Jatuh ke antrean offline Vault jika pengiriman gagal
      }
    }

    const localReport: Report = {
      id: clientLocalId,
      client_local_id: clientLocalId,
      ...input,
      status: 'offline',
      confirmations_count: 0,
      user_id: user?.id ?? null,
      created_at: nowIso,
      is_synced: false,
      is_draft: asDraft,
    };

    addReport(localReport);

    const queueItem: OfflineQueueItem = {
      client_local_id: clientLocalId,
      payload: input,
      photo_item: vaultPhoto,
      created_at: nowIso,
      retry_count: 0,
      status: 'pending',
    };
    enqueueReport(queueItem);
    saveOfflineQueue(useVaultStore.getState().queue);

    setSubmitting(false);
    Alert.alert(
      asDraft ? 'Disimpan ke Vault' : 'Disimpan ke Antrean Offline',
      asDraft
        ? 'Draf laporan tersimpan aman di Vault lokal.'
        : 'Laporan disimpan di Vault dan akan disinkronkan otomatis saat koneksi & akun tersedia.',
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.backgroundPrimary }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View
          style={[
            styles.header,
            {
              borderBottomColor: colors.border,
              backgroundColor: colors.headerBg,
            },
          ]}
        >
          <Pressable
            onPress={() => navigation.goBack()}
            accessibilityLabel="Kembali"
            style={[
              styles.backBtn,
              {
                backgroundColor: colors.surfaceCard,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            Buat Laporan Baru
          </Text>
          <View
            style={[
              styles.draftBadge,
              {
                backgroundColor: colors.pendingBg,
                borderColor: 'rgba(245, 158, 11, 0.35)',
              },
            ]}
          >
            <View
              style={[styles.draftDot, { backgroundColor: colors.pending }]}
            />
            <Text style={[styles.draftText, { color: colors.pendingText }]}>
              Draf
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <WatermarkCameraView
            latitude={currentLat}
            longitude={currentLng}
            accuracyMeters={accuracy}
            photoUri={capturedPhoto?.localUri ?? null}
            onPhotoCaptured={handlePhotoCaptured}
            onPhotoRemoved={() => setCapturedPhoto(null)}
          />

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Kategori Laporan
            </Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => {
                const meta = categoryMeta[cat];
                const selected = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.categoryCard,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.surfaceCard,
                      },
                      selected && {
                        borderColor: meta.color,
                        backgroundColor: `${meta.color}1A`,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.catDot,
                        { backgroundColor: meta.color },
                      ]}
                    />
                    <Text
                      style={[styles.catLabel, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {meta.shortLabel}
                    </Text>
                    {selected && (
                      <Ionicons name="checkmark" size={16} color={meta.color} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Tingkat Keparahan
            </Text>
            <View style={styles.severityRow}>
              {SEVERITIES.map((sev) => {
                const meta = severityMeta[sev];
                const selected = severity === sev;
                return (
                  <Pressable
                    key={sev}
                    onPress={() => setSeverity(sev)}
                    style={[
                      styles.severityPill,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.surfaceCard,
                      },
                      selected && {
                        borderColor: meta.color,
                        backgroundColor: `${meta.color}20`,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.severityText,
                        { color: selected ? meta.color : colors.textBody },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Judul Laporan
            </Text>
            <TextInput
              value={title}
              onChangeText={(val) => {
                setTitle(val);
                setFormError(null);
              }}
              maxLength={75}
              placeholder="Contoh: Jalan berlubang di persimpangan"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceCard,
                  color: colors.textPrimary,
                },
              ]}
            />
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Alamat / Patokan Lokasi
            </Text>
            <TextInput
              value={address}
              onChangeText={setAddress}
              maxLength={120}
              placeholder="Jl. Soekarno-Hatta, Kota Malang"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceCard,
                  color: colors.textPrimary,
                },
              ]}
            />
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Deskripsi Kondisi
            </Text>
            <TextInput
              value={description}
              onChangeText={(val) => {
                setDescription(val);
                setFormError(null);
              }}
              maxLength={750}
              multiline
              numberOfLines={3}
              placeholder="Ceritakan kondisi yang Anda temukan..."
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                styles.textArea,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceCard,
                  color: colors.textPrimary,
                },
              ]}
            />
          </View>

          <View
            style={[
              styles.gpsCard,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceCard,
              },
            ]}
          >
            <View
              style={[
                styles.gpsIconBox,
                {
                  backgroundColor: colors.brandSoft,
                  borderColor: colors.brandBorder,
                },
              ]}
            >
              <Ionicons name="location" size={22} color={colors.brandPrimary} />
            </View>
            <View style={styles.gpsInfo}>
              <View style={styles.gpsHeader}>
                <Text style={[styles.gpsTitle, { color: colors.textPrimary }]}>
                  Lokasi GPS
                </Text>
                <View
                  style={[
                    styles.accuracyPill,
                    { backgroundColor: colors.verifiedBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.accuracyText,
                      { color: colors.verifiedText },
                    ]}
                  >
                    {accuracy ? `±${Math.round(accuracy)} m` : 'Default Malang'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.gpsCoords, { color: colors.textBody }]}>
                {formatCoordinates(currentLat, currentLng)}
              </Text>
              <Pressable
                onPress={() => void refreshOnce()}
                style={styles.refreshGpsBtn}
              >
                <Ionicons name="locate" size={15} color={colors.brandPrimary} />
                <Text
                  style={[
                    styles.refreshGpsText,
                    { color: colors.brandPrimary },
                  ]}
                >
                  Perbarui Titik GPS
                </Text>
              </Pressable>
              {gpsError && (
                <Text style={[styles.errorText, { color: colors.dangerText }]}>
                  {gpsError}
                </Text>
              )}
            </View>
          </View>

          {formError && (
            <Text style={[styles.errorText, { color: colors.dangerText }]}>
              {formError}
            </Text>
          )}
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              borderTopColor: colors.border,
              backgroundColor: colors.headerBg,
            },
          ]}
        >
          <Pressable
            onPress={() => void handleSave(true)}
            disabled={submitting}
            style={[
              styles.vaultBtn,
              {
                borderColor: colors.brandBorder,
                backgroundColor: colors.surfaceCard,
              },
            ]}
          >
            <Ionicons
              name="archive-outline"
              size={17}
              color={colors.brandPrimary}
            />
            <Text
              style={[styles.vaultBtnText, { color: colors.brandPrimary }]}
            >
              Simpan Vault
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void handleSave(false)}
            disabled={submitting}
            style={[
              styles.submitBtn,
              { backgroundColor: colors.brandPrimary },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.onBrand} />
            ) : (
              <>
                <Ionicons name="send" size={16} color={colors.onBrand} />
                <Text
                  style={[styles.submitBtnText, { color: colors.onBrand }]}
                >
                  Kirim Laporan
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
  },
  draftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  draftDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  draftText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  section: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryCard: {
    width: '48.5%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  catLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  severityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  severityPill: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  severityText: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    fontSize: 15,
  },
  textArea: {
    minHeight: 86,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  gpsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  gpsIconBox: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsInfo: {
    flex: 1,
    gap: 3,
  },
  gpsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gpsTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  accuracyPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.35)',
  },
  accuracyText: {
    fontSize: 11,
    fontWeight: '600',
  },
  gpsCoords: {
    fontSize: 13,
  },
  refreshGpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingTop: 4,
  },
  refreshGpsText: {
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
  },
  vaultBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  vaultBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  submitBtn: {
    flex: 1.25,
    minHeight: 46,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
