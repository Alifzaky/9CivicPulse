import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { radii, spacing } from '../theme/tokens';
import type { Report, ReportCategory } from '../types/report';
import { formatDistance } from '../utils/spatial';

interface ReportCardProps {
  report: Report;
  distanceMeters?: number | null;
  onPress: (report: Report) => void;
}

function getCategoryIcon(category: ReportCategory): keyof typeof Ionicons.glyphMap {
  switch (category) {
    case 'jalan_rusak':
      return 'warning-outline';
    case 'lampu_jalan':
      return 'bulb-outline';
    case 'banjir':
      return 'water-outline';
    case 'fasilitas_umum':
      return 'business-outline';
  }
}

function formatRelativeTime(isoDate: string): string {
  const diffMins = Math.max(
    0,
    Math.floor((Date.now() - new Date(isoDate).getTime()) / 60_000)
  );
  if (diffMins === 0) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} mnt lalu`;
  const hours = Math.floor(diffMins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hr lalu`;
}

export const ReportCard = React.memo(function ReportCard({
  report,
  distanceMeters,
  onPress,
}: ReportCardProps) {
  const { colors, categoryMeta, statusMeta: statusMap } = useAppTheme();
  const catMeta = categoryMeta[report.category];
  const statusKey = report.is_synced ? report.status : 'offline';
  const statusMeta = statusMap[statusKey];
  const photoSource = report.local_photo_uri ?? report.photo_url ?? null;

  return (
    <Pressable
      onPress={() => onPress(report)}
      accessibilityRole="button"
      accessibilityLabel={`${report.title}, ${catMeta.label}`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surfaceCard,
          borderColor: pressed ? colors.brandPrimary : colors.border,
        },
        pressed && styles.cardPressed,
      ]}
    >
      <View
        style={[
          styles.thumb,
          {
            borderColor: colors.border,
            backgroundColor: colors.backgroundPrimary,
          },
        ]}
      >
        {photoSource ? (
          <>
            <Image source={{ uri: photoSource }} style={styles.thumbImage} />
            <View style={styles.gpsWatermarkPill}>
              <Ionicons name="location" size={10} color="#38BDF8" />
              <Text style={styles.gpsWatermarkText}>GPS</Text>
            </View>
          </>
        ) : (
          <View
            style={[
              styles.thumbPlaceholder,
              { backgroundColor: `${catMeta.color}18` },
            ]}
          >
            <Ionicons
              name={getCategoryIcon(report.category)}
              size={26}
              color={catMeta.color}
            />
          </View>
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <View
            style={[
              styles.categoryBadge,
              {
                borderColor: `${catMeta.color}55`,
                backgroundColor: `${catMeta.color}18`,
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: catMeta.color }]} />
            <Text style={[styles.categoryText, { color: catMeta.color }]}>
              {catMeta.shortLabel}
            </Text>
          </View>

          {typeof distanceMeters === 'number' && Number.isFinite(distanceMeters) && (
            <View
              style={[
                styles.distanceBadge,
                {
                  backgroundColor: colors.distanceBg,
                  borderColor: colors.brandBorder,
                },
              ]}
            >
              <Ionicons
                name="navigate-outline"
                size={11}
                color={colors.distanceText}
              />
              <Text style={[styles.distanceText, { color: colors.distanceText }]}>
                {formatDistance(distanceMeters)}
              </Text>
            </View>
          )}
        </View>

        <Text
          style={[styles.title, { color: colors.textPrimary }]}
          numberOfLines={2}
        >
          {report.title}
        </Text>
        <Text
          style={[styles.address, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {report.address}
        </Text>

        <View style={styles.metaRow}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: statusMeta.bgColor,
                borderColor: statusMeta.borderColor,
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: statusMeta.color }]} />
            <Text style={[styles.statusText, { color: statusMeta.color }]}>
              {statusMeta.label}
            </Text>
          </View>

          <View style={styles.timeRow}>
            <Ionicons name="time-outline" size={13} color={colors.textSecondary} />
            <Text style={[styles.timeText, { color: colors.textSecondary }]}>
              {formatRelativeTime(report.created_at)}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  cardPressed: {
    opacity: 0.92,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsWatermarkPill: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(8, 14, 24, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  gpsWatermarkText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  body: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '600',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  address: {
    fontSize: 12,
  },
  metaRow: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
  },
});
