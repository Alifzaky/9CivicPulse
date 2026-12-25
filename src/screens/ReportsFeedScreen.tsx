import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { CategoryChip } from '../components/CategoryChip';
import { OfflineBanner } from '../components/OfflineBanner';
import { ReportCard } from '../components/ReportCard';
import { ReportDetailSheet } from '../components/ReportDetailSheet';
import { SkeletonCard } from '../components/SkeletonCard';
import { DEFAULT_MALANG_CENTER } from '../data/mockReports';
import { useAppTheme } from '../hooks/useAppTheme';
import { useGeofencing } from '../hooks/useGeofencing';
import { useLocationTracking } from '../hooks/useLocationTracking';
import { useReportSearch } from '../hooks/useReportSearch';
import {
  confirmReportOnServer,
  fetchReportsWithFallback,
} from '../services/reportService';
import { useAuthStore } from '../store/useAuthStore';
import { useReportStore } from '../store/useReportStore';
import { radii, spacing } from '../theme/tokens';
import type { Report } from '../types/report';
import { formatDistance, haversineDistance } from '../utils/spatial';

export function ReportsFeedScreen() {
  const { colors } = useAppTheme();
  const navigation = useNavigation();
  const { location } = useLocationTracking();
  const filteredReports = useReportSearch(location);
  const { primaryAlert } = useGeofencing(location);

  const [refreshing, setRefreshing] = useState(false);
  const [dismissedAlert, setDismissedAlert] = useState(false);

  const isLoading = useReportStore((s) => s.isLoading);
  const isOffline = useReportStore((s) => s.isOffline);
  const filter = useReportStore((s) => s.filter);
  const setFilter = useReportStore((s) => s.setFilter);
  const setReports = useReportStore((s) => s.setReports);
  const setOffline = useReportStore((s) => s.setOffline);
  const selectedReportId = useReportStore((s) => s.selectedReportId);
  const selectReport = useReportStore((s) => s.selectReport);
  const confirmedReportIds = useReportStore((s) => s.confirmedReportIds);
  const markConfirmed = useReportStore((s) => s.markConfirmed);
  const user = useAuthStore((s) => s.user);

  const origin = useMemo(
    () =>
      location ?? {
        latitude: DEFAULT_MALANG_CENTER.latitude,
        longitude: DEFAULT_MALANG_CENTER.longitude,
      },
    [location]
  );

  const selectedReport = useMemo(
    () => filteredReports.find((r) => r.id === selectedReportId) ?? null,
    [filteredReports, selectedReportId]
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await fetchReportsWithFallback();
      setReports(result.reports);
      setOffline(result.isOffline);
    } finally {
      setRefreshing(false);
    }
  }, [setOffline, setReports]);

  const handleConfirm = useCallback(
    async (report: Report) => {
      markConfirmed(report.id);
      if (user && !user.is_demo) {
        try {
          await confirmReportOnServer(report.id, user.id);
        } catch {
          // Pertahankan konfirmasi lokal
        }
      }
    },
    [markConfirmed, user]
  );

  const renderItem = useCallback(
    ({ item }: { item: Report }) => {
      const dist = haversineDistance(
        origin.latitude,
        origin.longitude,
        item.latitude,
        item.longitude
      );
      return (
        <ReportCard
          report={item}
          distanceMeters={dist}
          onPress={(rep) => selectReport(rep.id)}
        />
      );
    },
    [origin.latitude, origin.longitude, selectReport]
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.backgroundPrimary }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View>
            <View style={styles.brandTag}>
              <Ionicons name="pulse" size={14} color={colors.brandPrimary} />
              <Text
                style={[styles.brandTagText, { color: colors.brandPrimary }]}
              >
                Civic Pulse
              </Text>
            </View>
            <Text style={[styles.heading, { color: colors.textPrimary }]}>
              Laporan Sekitar
            </Text>
          </View>

          <View
            style={[
              styles.realtimeBadge,
              {
                backgroundColor: colors.verifiedBg,
                borderColor: 'rgba(34, 197, 94, 0.3)',
              },
            ]}
          >
            <View
              style={[
                styles.realtimeDot,
                { backgroundColor: colors.verified },
              ]}
            />
            <Text style={[styles.realtimeText, { color: colors.verifiedText }]}>
              {isOffline ? 'Lokal' : 'Real-time'}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.brandPrimary} />
          <TextInput
            value={filter.query}
            onChangeText={(text) => setFilter({ query: text })}
            placeholder="Cari laporan atau lokasi..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
          {filter.query.length > 0 && (
            <Pressable
              onPress={() => setFilter({ query: '' })}
              accessibilityLabel="Hapus pencarian"
              style={styles.clearBtn}
            >
              <Ionicons name="close" size={16} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          <CategoryChip
            label={filter.sortBy === 'terdekat' ? 'Terdekat' : 'Terbaru'}
            selected={filter.sortBy === 'terdekat'}
            onPress={() =>
              setFilter({
                sortBy: filter.sortBy === 'terdekat' ? 'terbaru' : 'terdekat',
              })
            }
          />
          <CategoryChip
            label="Risiko Tinggi"
            selected={filter.highRiskOnly}
            onPress={() => setFilter({ highRiskOnly: !filter.highRiskOnly })}
          />
          <CategoryChip
            label="Banjir"
            dotColor={colors.banjir}
            selected={filter.category === 'banjir'}
            onPress={() =>
              setFilter({
                category: filter.category === 'banjir' ? 'semua' : 'banjir',
              })
            }
          />
          <CategoryChip
            label="Jalan Rusak"
            dotColor={colors.jalanRusak}
            selected={filter.category === 'jalan_rusak'}
            onPress={() =>
              setFilter({
                category:
                  filter.category === 'jalan_rusak' ? 'semua' : 'jalan_rusak',
              })
            }
          />
        </ScrollView>
      </View>

      {isLoading && filteredReports.length === 0 ? (
        <View style={styles.skeletonList}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <FlatList
          data={filteredReports}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.brandPrimary}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {isOffline && (
                <OfflineBanner variant="offline" onRetry={handleRefresh} />
              )}
              {primaryAlert && !dismissedAlert && (
                <OfflineBanner
                  variant="geofence"
                  title="Peringatan Area Rawan"
                  message={`Anda berada ${formatDistance(primaryAlert.distance_meters)} dari ${primaryAlert.zone.name}`}
                  onDismiss={() => setDismissedAlert(true)}
                />
              )}
              <View style={styles.countRow}>
                <Text
                  style={[styles.sectionTitle, { color: colors.textPrimary }]}
                >
                  {filter.sortBy === 'terdekat'
                    ? 'Laporan Terdekat'
                    : 'Laporan Terbaru'}
                </Text>
                <View
                  style={[
                    styles.countPill,
                    {
                      backgroundColor: colors.brandSoft,
                      borderColor: colors.brandBorder,
                    },
                  ]}
                >
                  <Text
                    style={[styles.countText, { color: colors.brandChipText }]}
                  >
                    {filteredReports.length} laporan
                  </Text>
                </View>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyBox,
                {
                  backgroundColor: colors.surfaceCard,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[styles.emptyText, { color: colors.textSecondary }]}
              >
                Tidak ada laporan yang cocok. Coba kata kunci atau filter lain.
              </Text>
            </View>
          }
        />
      )}

      <ReportDetailSheet
        report={selectedReport}
        distanceMeters={
          selectedReport
            ? haversineDistance(
                origin.latitude,
                origin.longitude,
                selectedReport.latitude,
                selectedReport.longitude
              )
            : null
        }
        isConfirmed={
          selectedReport ? confirmedReportIds.includes(selectedReport.id) : false
        }
        onClose={() => selectReport(null)}
        onFocusMap={() => {
          selectReport(null);
          navigation.navigate('Peta' as never);
        }}
        onConfirm={handleConfirm}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  brandTagText: {
    fontSize: 13,
    fontWeight: '600',
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  realtimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  realtimeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  realtimeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  clearBtn: {
    padding: 4,
  },
  filtersRow: {
    gap: 8,
  },
  skeletonList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  listHeader: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  countPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
  },
  separator: {
    height: spacing.sm,
  },
  emptyBox: {
    padding: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
