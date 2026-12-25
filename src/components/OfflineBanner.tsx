import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { radii, spacing } from '../theme/tokens';

interface OfflineBannerProps {
  variant?: 'offline' | 'geofence';
  title?: string;
  message?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export const OfflineBanner = React.memo(function OfflineBanner({
  variant = 'offline',
  title,
  message,
  onRetry,
  onDismiss,
}: OfflineBannerProps) {
  const { colors } = useAppTheme();
  const isOffline = variant === 'offline';

  const resolvedTitle =
    title ?? (isOffline ? 'Mode Offline' : 'Peringatan Area Rawan');
  const resolvedMessage =
    message ??
    (isOffline
      ? 'Koneksi terputus. Menampilkan data lokal & laporan baru akan disimpan di Vault.'
      : 'Anda berada di dekat atau di dalam zona rawan bencana.');

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        isOffline
          ? {
              backgroundColor: colors.pendingBg,
              borderColor: 'rgba(245, 158, 11, 0.4)',
            }
          : {
              backgroundColor: colors.dangerBg,
              borderColor: 'rgba(239, 68, 68, 0.45)',
            },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          isOffline ? styles.offlineIconBox : styles.geofenceIconBox,
        ]}
      >
        <Ionicons
          name={isOffline ? 'cloud-offline-outline' : 'warning-outline'}
          size={19}
          color={isOffline ? colors.pendingText : colors.dangerText}
        />
      </View>

      <View style={styles.content}>
        <Text
          style={[
            styles.title,
            { color: isOffline ? colors.pendingText : colors.dangerText },
          ]}
        >
          {resolvedTitle}
        </Text>
        <Text style={[styles.message, { color: colors.textPrimary }]}>
          {resolvedMessage}
        </Text>
      </View>

      {onRetry && (
        <Pressable
          onPress={onRetry}
          accessibilityLabel="Coba sambungkan ulang"
          style={styles.actionButton}
        >
          <Ionicons name="refresh-outline" size={18} color={colors.brandPrimary} />
        </Pressable>
      )}

      {onDismiss && (
        <Pressable
          onPress={onDismiss}
          accessibilityLabel="Tutup peringatan"
          style={styles.actionButton}
        >
          <Ionicons name="close" size={18} color={colors.textSecondary} />
        </Pressable>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.sm + 2,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineIconBox: {
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
  },
  geofenceIconBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  message: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
