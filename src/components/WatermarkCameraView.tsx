import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import ViewShot, { captureRef } from 'react-native-view-shot';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { savePhotoToVault } from '../services/vaultStorage';
import { radii } from '../theme/tokens';
import { formatWatermarkLine, type WatermarkMetadata } from '../utils/watermark';

export interface CapturedWatermarkedPhoto {
  localUri: string;
  filename: string;
  coords: string;
  accuracyMeters: number | null;
  timestampIso: string;
  sizeBytes: number;
  sizeMb: number;
}

interface WatermarkCameraViewProps {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  photoUri: string | null;
  onPhotoCaptured: (result: CapturedWatermarkedPhoto) => void;
  onPhotoRemoved: () => void;
}

export const WatermarkCameraView = React.memo(function WatermarkCameraView({
  latitude,
  longitude,
  accuracyMeters,
  photoUri,
  onPhotoCaptured,
  onPhotoRemoved,
}: WatermarkCameraViewProps) {
  const { colors } = useAppTheme();
  const [rawImageUri, setRawImageUri] = useState<string | null>(null);
  const [pendingMeta, setPendingMeta] = useState<WatermarkMetadata | null>(null);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const viewShotRef = useRef<React.ComponentRef<typeof ViewShot> | null>(null);

  const burnWatermarkAndSave = useCallback(
    async (sourceUri: string, meta: WatermarkMetadata) => {
      setRawImageUri(sourceUri);
      setPendingMeta(meta);
      setProcessing(true);
      setErrorMsg(null);

      requestAnimationFrame(() => {
        setTimeout(async () => {
          try {
            let finalUri = sourceUri;
            if (viewShotRef.current) {
              finalUri = await captureRef(viewShotRef, {
                format: 'jpg',
                quality: 0.88,
              });
            }

            const filename = `IMG_CP${Date.now().toString(36).toUpperCase()}.jpg`;
            const saved = await savePhotoToVault(finalUri, filename);

            onPhotoCaptured({
              localUri: saved.localUri,
              filename,
              coords: `${meta.latitude.toFixed(4)}, ${meta.longitude.toFixed(4)}`,
              accuracyMeters: meta.accuracyMeters,
              timestampIso: meta.timestampIso,
              sizeBytes: saved.sizeBytes,
              sizeMb: saved.sizeMb,
            });
          } catch (err) {
            setErrorMsg(
              err instanceof Error
                ? `Gagal menyimpan foto ber-watermark: ${err.message}`
                : 'Gagal memproses foto bukti.'
            );
          } finally {
            setRawImageUri(null);
            setPendingMeta(null);
            setProcessing(false);
          }
        }, 120);
      });
    },
    [onPhotoCaptured]
  );

  const handleOpenCamera = useCallback(async () => {
    try {
      setErrorMsg(null);
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setErrorMsg(
          'Izin kamera ditolak. Aktifkan izin kamera di pengaturan perangkat.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.85,
        allowsEditing: false,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      await burnWatermarkAndSave(result.assets[0].uri, {
        latitude,
        longitude,
        accuracyMeters,
        timestampIso: new Date().toISOString(),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal membuka kamera: ${err.message}`
          : 'Kamera tidak dapat diakses.'
      );
    }
  }, [accuracyMeters, burnWatermarkAndSave, latitude, longitude]);

  const handlePickGallery = useCallback(async () => {
    try {
      setErrorMsg(null);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setErrorMsg(
          'Izin galeri ditolak. Aktifkan izin media di pengaturan perangkat.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
        allowsEditing: false,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      await burnWatermarkAndSave(result.assets[0].uri, {
        latitude,
        longitude,
        accuracyMeters,
        timestampIso: new Date().toISOString(),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal membuka galeri: ${err.message}`
          : 'Galeri tidak dapat diakses.'
      );
    }
  }, [accuracyMeters, burnWatermarkAndSave, latitude, longitude]);

  const watermarkText = formatWatermarkLine(
    pendingMeta ?? {
      latitude,
      longitude,
      accuracyMeters,
      timestampIso: new Date().toISOString(),
    }
  );

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.previewBox,
          {
            borderColor: colors.border,
            backgroundColor: colors.surfaceCard,
          },
        ]}
      >
        {rawImageUri ? (
          <ViewShot
            ref={viewShotRef}
            options={{ format: 'jpg', quality: 0.88 }}
            style={styles.viewShot}
          >
            <Image source={{ uri: rawImageUri }} style={styles.image} />
            <View style={styles.watermarkOverlay}>
              <Ionicons name="locate" size={13} color="#38BDF8" />
              <Text style={styles.watermarkText}>{watermarkText}</Text>
            </View>
          </ViewShot>
        ) : photoUri ? (
          <>
            <Image source={{ uri: photoUri }} style={styles.image} />
            <View style={styles.topActions}>
              <Pressable
                onPress={handleOpenCamera}
                disabled={processing}
                style={styles.actionChip}
              >
                <Ionicons name="camera-outline" size={15} color="#F8FAFC" />
                <Text style={styles.actionChipText}>Ganti</Text>
              </Pressable>
              <Pressable
                onPress={onPhotoRemoved}
                accessibilityLabel="Hapus foto bukti"
                style={styles.iconActionBtn}
              >
                <Ionicons name="close" size={17} color="#F8FAFC" />
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <View
              style={[
                styles.cameraIconCircle,
                {
                  borderColor: colors.brandBorder,
                  backgroundColor: colors.brandSoft,
                },
              ]}
            >
              <Ionicons
                name="camera-outline"
                size={24}
                color={colors.brandPrimary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Ambil Foto Bukti Ber-Watermark
            </Text>
            <View style={styles.buttonRow}>
              <Pressable
                onPress={handleOpenCamera}
                disabled={processing}
                style={[
                  styles.captureBtn,
                  { backgroundColor: colors.brandPrimary },
                ]}
              >
                <Ionicons name="camera" size={16} color={colors.onBrand} />
                <Text
                  style={[styles.captureBtnText, { color: colors.onBrand }]}
                >
                  Kamera
                </Text>
              </Pressable>
              <Pressable
                onPress={handlePickGallery}
                disabled={processing}
                style={[
                  styles.galleryBtn,
                  {
                    borderColor: colors.brandBorder,
                    backgroundColor: colors.brandChipBg,
                  },
                ]}
              >
                <Ionicons
                  name="images-outline"
                  size={16}
                  color={colors.brandChipText}
                />
                <Text
                  style={[
                    styles.galleryBtnText,
                    { color: colors.brandChipText },
                  ]}
                >
                  Galeri
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {processing && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator color={colors.brandPrimary} />
            <Text style={styles.loadingText}>Menyematkan watermark GPS…</Text>
          </View>
        )}

        {!rawImageUri && (
          <View
            style={[
              styles.bottomBar,
              {
                backgroundColor: colors.overlayBg,
                borderTopColor: colors.border,
              },
            ]}
          >
            <Ionicons name="locate" size={13} color={colors.brandPrimary} />
            <Text
              style={[styles.bottomBarText, { color: colors.textBody }]}
              numberOfLines={1}
            >
              {watermarkText}
            </Text>
          </View>
        )}
      </View>

      {errorMsg && (
        <Text style={[styles.errorText, { color: colors.dangerText }]}>
          {errorMsg}
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  previewBox: {
    aspectRatio: 16 / 9,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  viewShot: {
    flex: 1,
    backgroundColor: '#0B1120',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  watermarkOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: 'rgba(11, 17, 32, 0.9)',
    borderTopWidth: 1,
    borderTopColor: '#26334D',
  },
  watermarkText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  topActions: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    gap: 8,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: 'rgba(11, 17, 32, 0.9)',
    borderWidth: 1,
    borderColor: '#26334D',
  },
  actionChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11, 17, 32, 0.9)',
    borderWidth: 1,
    borderColor: '#26334D',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingBottom: 24,
  },
  cameraIconCircle: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: radii.md,
  },
  captureBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  galleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  galleryBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(11, 17, 32, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
  },
  bottomBarText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
  },
  errorText: {
    fontSize: 12,
  },
});
