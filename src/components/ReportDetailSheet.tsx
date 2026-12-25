import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { radii, spacing } from '../theme/tokens';
import { REPORT_STATUS_TRANSITIONS } from '../types/report';
import type {
  PersistedReportStatus,
  Report,
  ReportStatusLog,
} from '../types/report';
import { useAuthStore } from '../store/useAuthStore';
import { useReportStore } from '../store/useReportStore';
import {
  fetchReportStatusLogs,
  updateReportStatus,
} from '../services/reportService';
import { formatDistance } from '../utils/spatial';
import { formatCoordinates, formatIndonesianTimestamp } from '../utils/watermark';

interface ReportDetailSheetProps {
  report: Report | null;
  distanceMeters: number | null;
  isConfirmed: boolean;
  onClose: () => void;
  onFocusMap: (report: Report) => void;
  onConfirm: (report: Report) => void;
}

export const ReportDetailSheet = React.memo(function ReportDetailSheet({
  report,
  distanceMeters,
  isConfirmed,
  onClose,
  onFocusMap,
  onConfirm,
}: ReportDetailSheetProps) {
  const { colors, categoryMeta, statusMeta: statusMap } = useAppTheme();
  const { height } = useWindowDimensions();
  const [expanded, setExpanded] = useState(false);
  const role = useAuthStore((state) => state.user?.role);
  const upsertReport = useReportStore((state) => state.upsertReport);
  const [statusComment, setStatusComment] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(null);
  const [statusLogs, setStatusLogs] = useState<ReportStatusLog[]>([]);
  const [isLoadingStatusLogs, setIsLoadingStatusLogs] = useState(false);
  const [statusLogsError, setStatusLogsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setStatusComment('');
    setStatusUpdateError(null);
    setStatusLogs([]);
    setStatusLogsError(null);

    if (!report || role !== 'petugas' || !report.is_synced) {
      setIsLoadingStatusLogs(false);
      return () => {
        active = false;
      };
    }

    setIsLoadingStatusLogs(true);
    void fetchReportStatusLogs(report.id)
      .then((logs) => {
        if (active) setStatusLogs(logs);
      })
      .catch((error: unknown) => {
        if (active) {
          setStatusLogsError(
            error instanceof Error
              ? error.message
              : 'Gagal memuat riwayat status laporan.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingStatusLogs(false);
      });

    return () => {
      active = false;
    };
  }, [report?.id, report?.is_synced, report?.status, role]);

  const handleStatusChange = async (newStatus: PersistedReportStatus) => {
    if (
      !report ||
      role !== 'petugas' ||
      !report.is_synced ||
      report.status === 'offline'
    ) {
      return;
    }

    setIsUpdatingStatus(true);
    setStatusUpdateError(null);
    try {
      await updateReportStatus(
        report.id,
        report.status,
        newStatus,
        statusComment
      );
      upsertReport({ ...report, status: newStatus, is_synced: true });
      setStatusComment('');
    } catch (error) {
      setStatusUpdateError(
        error instanceof Error
          ? error.message
          : 'Gagal memperbarui status laporan.'
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (!report) {
    return null;
  }

  const catMeta = categoryMeta[report.category];
  const statusKey = report.is_synced ? report.status : 'offline';
  const statusMeta = statusMap[statusKey];
  const photoUri = report.local_photo_uri ?? report.photo_url ?? null;
  const coordsText =
    report.watermarked_coords ??
    formatCoordinates(report.latitude, report.longitude);
  const sheetHeight = expanded ? height * 0.88 : height * 0.68;
  const availableStatuses =
    report.status === 'offline'
      ? []
      : REPORT_STATUS_TRANSITIONS[report.status];

  return (
    <Modal
      visible={Boolean(report)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTouch} onPress={onClose} />
        <Animated.View
          entering={SlideInDown.duration(220)}
          exiting={SlideOutDown.duration(180)}
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
            },
          ]}
        >
          <Pressable
            onPress={() => setExpanded((prev) => !prev)}
            accessibilityLabel={
              expanded ? 'Perkecil panel detail' : 'Perluas panel detail'
            }
            style={styles.handleArea}
          >
            <View style={styles.handleBar} />
          </Pressable>

          <View style={styles.headerRow}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              Detail Laporan
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Tutup detail laporan"
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.photoBox,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.backgroundPrimary,
                },
              ]}
            >
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.photo} />
              ) : (
                <View style={styles.photoEmpty}>
                  <Ionicons
                    name="image-outline"
                    size={36}
                    color={colors.textSecondary}
                  />
                  <Text
                    style={[styles.photoEmptyText, { color: colors.textSecondary }]}
                  >
                    Foto laporan belum tersedia
                  </Text>
                </View>
              )}
              <View style={styles.photoWatermark}>
                <Ionicons name="location" size={13} color="#A3DDF9" />
                <Text style={styles.photoWatermarkText}>
                  {coordsText} • {formatIndonesianTimestamp(report.created_at)}
                </Text>
              </View>
            </View>

            <View style={styles.badgesRow}>
              <View
                style={[
                  styles.pill,
                  {
                    borderColor: `${catMeta.color}55`,
                    backgroundColor: `${catMeta.color}1C`,
                  },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: catMeta.color }]} />
                <Text style={[styles.pillText, { color: catMeta.color }]}>
                  {catMeta.label}
                </Text>
              </View>

              <View
                style={[
                  styles.pill,
                  {
                    borderColor: statusMeta.borderColor,
                    backgroundColor: statusMeta.bgColor,
                  },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: statusMeta.color }]} />
                <Text style={[styles.pillText, { color: statusMeta.color }]}>
                  {statusMeta.label}
                </Text>
              </View>

              <View
                style={[
                  styles.idPill,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceElevated,
                  },
                ]}
              >
                <Text style={[styles.idText, { color: colors.textSecondary }]}>
                  {report.id}
                </Text>
              </View>
            </View>

            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {report.title}
            </Text>

            <View style={styles.statsGrid}>
              <View
                style={[
                  styles.statCard,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceElevated,
                  },
                ]}
              >
                <View style={styles.statHeader}>
                  <Ionicons
                    name="navigate-outline"
                    size={15}
                    color={colors.brandPrimary}
                  />
                  <Text style={[styles.statLabel, { color: colors.textBody }]}>
                    Jarak Garis Lurus
                  </Text>
                </View>
                <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                  {distanceMeters !== null ? formatDistance(distanceMeters) : '—'}
                </Text>
                <Text style={[styles.statSub, { color: colors.textSecondary }]}>
                  Estimasi Haversine, bukan rute
                </Text>
              </View>

              <View
                style={[
                  styles.statCard,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceElevated,
                  },
                ]}
              >
                <View style={styles.statHeader}>
                  <Ionicons
                    name="people-outline"
                    size={15}
                    color={colors.brandPrimary}
                  />
                  <Text style={[styles.statLabel, { color: colors.textBody }]}>
                    Konfirmasi Warga
                  </Text>
                </View>
                <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                  {report.confirmations_count}
                </Text>
                <Text style={[styles.statSub, { color: colors.textSecondary }]}>
                  Laporan terverifikasi warga
                </Text>
              </View>
            </View>

            <Text style={[styles.description, { color: colors.textBody }]}>
              {report.description}
            </Text>

            <View style={styles.addressRow}>
              <Ionicons
                name="location-outline"
                size={16}
                color={colors.brandPrimary}
              />
              <Text style={[styles.addressText, { color: colors.textSecondary }]}>
                {report.address}
              </Text>
            </View>

            {role === 'petugas' && (
              <View
                style={[
                  styles.staffPanel,
                  {
                    borderColor: colors.brandBorder,
                    backgroundColor: colors.surfaceElevated,
                  },
                ]}
              >
                <View style={styles.staffPanelHeader}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={colors.brandPrimary}
                  />
                  <Text style={[styles.staffPanelTitle, { color: colors.textPrimary }]}>
                    Panel Petugas
                  </Text>
                </View>

                {!report.is_synced || report.status === 'offline' ? (
                  <Text style={[styles.staffPanelMessage, { color: colors.textSecondary }]}>
                    Sinkronkan laporan sebelum mengubah status.
                  </Text>
                ) : (
                  <>
                    <TextInput
                      value={statusComment}
                      onChangeText={setStatusComment}
                      editable={!isUpdatingStatus}
                      maxLength={280}
                      multiline
                      placeholder="Catatan singkat (opsional)"
                      placeholderTextColor={colors.textSecondary}
                      style={[
                        styles.statusCommentInput,
                        {
                          color: colors.textPrimary,
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceCard,
                        },
                      ]}
                    />

                    <View style={styles.statusActions}>
                      {availableStatuses.map((nextStatus) => (
                        <Pressable
                          key={nextStatus}
                          onPress={() => void handleStatusChange(nextStatus)}
                          disabled={isUpdatingStatus}
                          style={[
                            styles.statusAction,
                            {
                              borderColor: colors.brandBorder,
                              backgroundColor: colors.surfaceCard,
                            },
                            isUpdatingStatus && styles.disabledStatusAction,
                          ]}
                        >
                          {isUpdatingStatus ? (
                            <ActivityIndicator
                              size="small"
                              color={colors.brandPrimary}
                            />
                          ) : (
                            <Text
                              style={[
                                styles.statusActionText,
                                { color: colors.brandPrimary },
                              ]}
                            >
                              Tandai {statusMap[nextStatus].label}
                            </Text>
                          )}
                        </Pressable>
                      ))}
                      {availableStatuses.length === 0 && (
                        <Text
                          style={[
                            styles.staffPanelMessage,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Status laporan ini sudah final.
                        </Text>
                      )}
                    </View>
                  </>
                )}

                {statusUpdateError && (
                  <Text style={[styles.staffError, { color: colors.dangerText }]}>
                    {statusUpdateError}
                  </Text>
                )}

                <View style={styles.statusHistory}>
                  <Text
                    style={[
                      styles.statusHistoryTitle,
                      { color: colors.textPrimary },
                    ]}
                  >
                    Riwayat Status
                  </Text>
                  {isLoadingStatusLogs ? (
                    <ActivityIndicator size="small" color={colors.brandPrimary} />
                  ) : statusLogsError ? (
                    <Text style={[styles.staffPanelMessage, { color: colors.dangerText }]}>
                      {statusLogsError}
                    </Text>
                  ) : statusLogs.length === 0 ? (
                    <Text
                      style={[
                        styles.staffPanelMessage,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Belum ada riwayat status.
                    </Text>
                  ) : (
                    statusLogs.map((log) => (
                      <View
                        key={`${log.report_id}-${log.changed_by}-${log.created_at}`}
                        style={styles.statusHistoryItem}
                      >
                        <Text
                          style={[
                            styles.statusHistoryTransition,
                            { color: colors.textBody },
                          ]}
                        >
                          {statusMap[log.old_status].label} →{' '}
                          {statusMap[log.new_status].label}
                        </Text>
                        <Text
                          style={[
                            styles.staffPanelMessage,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {formatIndonesianTimestamp(log.created_at)}
                          {log.comment ? ` · ${log.comment}` : ''}
                        </Text>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}
          </ScrollView>

          <View
            style={[
              styles.footer,
              {
                borderTopColor: colors.border,
                backgroundColor: colors.surfaceCard,
              },
            ]}
          >
            <Pressable
              onPress={() => onFocusMap(report)}
              style={[
                styles.secondaryBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceElevated,
                },
              ]}
            >
              <Ionicons
                name="compass-outline"
                size={17}
                color={colors.brandPrimary}
              />
              <Text
                style={[styles.secondaryBtnText, { color: colors.textPrimary }]}
              >
                Arahkan Peta
              </Text>
            </Pressable>

            <Pressable
              onPress={() => onConfirm(report)}
              disabled={isConfirmed}
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.brandPrimary },
                isConfirmed && {
                  backgroundColor: colors.verifiedBg,
                  borderWidth: 1,
                  borderColor: 'rgba(34, 197, 94, 0.4)',
                },
              ]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color={isConfirmed ? colors.verifiedText : colors.onBrand}
              />
              <Text
                style={[
                  styles.primaryBtnText,
                  { color: isConfirmed ? colors.verifiedText : colors.onBrand },
                ]}
              >
                {isConfirmed ? 'Kondisi Dikonfirmasi' : 'Konfirmasi Kondisi'}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(6, 11, 23, 0.72)',
  },
  backdropTouch: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  handleArea: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#72849F',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  photoBox: {
    aspectRatio: 16 / 9,
    borderRadius: radii.md,
    overflow: 'hidden',
    borderWidth: 1,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoEmptyText: {
    fontSize: 13,
  },
  photoWatermark: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: 'rgba(7, 13, 24, 0.88)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.14)',
  },
  photoWatermarkText: {
    fontSize: 11,
    color: '#F8FAFC',
    fontWeight: '500',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  idPill: {
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  idText: {
    fontSize: 11,
    fontWeight: '600',
  },
  title: {
    fontSize: 21,
    fontWeight: '700',
    lineHeight: 26,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 4,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statSub: {
    fontSize: 11,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  addressText: {
    flex: 1,
    fontSize: 13,
  },
  staffPanel: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  staffPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  staffPanelTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  staffPanelMessage: {
    fontSize: 12,
    lineHeight: 17,
  },
  statusCommentInput: {
    minHeight: 62,
    maxHeight: 100,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: radii.sm,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  statusActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statusAction: {
    minHeight: 40,
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.sm,
  },
  disabledStatusAction: {
    opacity: 0.6,
  },
  statusActionText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  staffError: {
    fontSize: 12,
    lineHeight: 17,
  },
  statusHistory: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.25)',
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  statusHistoryTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  statusHistoryItem: {
    gap: 2,
  },
  statusHistoryTransition: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  primaryBtn: {
    flex: 1.25,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radii.md,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
