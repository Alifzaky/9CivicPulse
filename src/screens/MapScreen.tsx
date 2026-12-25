import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Circle } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { CategoryChip } from '../components/CategoryChip';
import { OfflineBanner } from '../components/OfflineBanner';
import { ReportDetailSheet } from '../components/ReportDetailSheet';
import { ReportMarker } from '../components/ReportMarker';
import { DEFAULT_MALANG_CENTER } from '../data/mockReports';
import { useAppTheme } from '../hooks/useAppTheme';
import { useGeofencing } from '../hooks/useGeofencing';
import { useLocationTracking } from '../hooks/useLocationTracking';
import { useReportSearch } from '../hooks/useReportSearch';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { confirmReportOnServer } from '../services/reportService';
import { useAuthStore } from '../store/useAuthStore';
import { useReportStore } from '../store/useReportStore';
import { radii, spacing } from '../theme/tokens';
import type { Report, ReportCategory } from '../types/report';
import {
  formatDistance,
  haversineDistance,
  normalizeCoordinates,
  normalizePositiveNumber,
} from '../utils/spatial';

const CATEGORY_OPTIONS: ReportCategory[] = [
  'jalan_rusak',
  'lampu_jalan',
  'banjir',
  'fasilitas_umum',
];

export function MapScreen() {
  const { isDark, colors, categoryMeta } = useAppTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const mapRef = useRef<MapView | null>(null);
  const [showZones, setShowZones] = useState(true);
  const [dismissedGeofence, setDismissedGeofence] = useState(false);

  const {
    location,
    accuracy,
    isTracking,
    error: gpsError,
    startTracking,
    stopTracking,
  } = useLocationTracking();

  const filteredReports = useReportSearch(location);
  const validReports = filteredReports.filter((report) =>
    normalizeCoordinates(report.latitude, report.longitude)
  );
  const { primaryAlert } = useGeofencing(location);

  const hazardZones = useReportStore((s) => s.hazardZones);
  const selectedReportId = useReportStore((s) => s.selectedReportId);
  const selectReport = useReportStore((s) => s.selectReport);
  const isOffline = useReportStore((s) => s.isOffline);
  const filter = useReportStore((s) => s.filter);
  const setFilter = useReportStore((s) => s.setFilter);
  const confirmedReportIds = useReportStore((s) => s.confirmedReportIds);
  const markConfirmed = useReportStore((s) => s.markConfirmed);
  const user = useAuthStore((s) => s.user);

  const selectedReport = useMemo(
    () => validReports.find((r) => r.id === selectedReportId) ?? null,
    [validReports, selectedReportId]
  );

  const selectedDistance = useMemo(() => {
    if (!selectedReport || !location) return null;
    return haversineDistance(
      location.latitude,
      location.longitude,
      selectedReport.latitude,
      selectedReport.longitude
    );
  }, [location, selectedReport]);

  const handleToggleGps = useCallback(async () => {
    if (isTracking) {
      stopTracking();
      return;
    }
    const ok = await startTracking();
    const coordinate = location
      ? normalizeCoordinates(location.latitude, location.longitude)
      : null;
    if (ok && coordinate && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          ...coordinate,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        500
      );
    }
  }, [isTracking, location, startTracking, stopTracking]);

  const handleFocusMap = useCallback(
    (report: Report) => {
      const coordinate = normalizeCoordinates(report.latitude, report.longitude);
      if (!coordinate) return;

      selectReport(null);
      mapRef.current?.animateToRegion(
        {
          ...coordinate,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        },
        450
      );
    },
    [selectReport]
  );

  const handleConfirmReport = useCallback(
    async (report: Report) => {
      markConfirmed(report.id);
      if (user && !user.is_demo) {
        try {
          await confirmReportOnServer(report.id, user.id);
        } catch {
          // Pertahankan konfirmasi lokal jika offline
        }
      }
    },
    [markConfirmed, user]
  );

  return (
    <View
      style={[styles.container, { backgroundColor: colors.backgroundPrimary }]}
    >
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={DEFAULT_MALANG_CENTER}
        userInterfaceStyle={isDark ? 'dark' : 'light'}
        showsUserLocation={isTracking}
        showsMyLocationButton={false}
      >
        {showZones &&
          hazardZones.map((zone) => {
            const center = normalizeCoordinates(zone.latitude, zone.longitude);
            const radius = normalizePositiveNumber(zone.radius_meters);
            if (!center || radius === null) return null;

            return (
              <Circle
                key={zone.id}
                center={center}
                radius={radius}
                strokeWidth={2}
                strokeColor="rgba(239, 68, 68, 0.85)"
                fillColor="rgba(239, 68, 68, 0.16)"
              />
            );
          })}

        {validReports.map((report) => (
          <ReportMarker
            key={report.id}
            report={report}
            selected={report.id === selectedReportId}
            onPress={selectReport}
          />
        ))}
      </MapView>

      <SafeAreaView style={styles.topOverlay} pointerEvents="box-none">
        <View style={styles.brandRow}>
          <View
            style={[
              styles.brandLeft,
              {
                backgroundColor: colors.overlayBg,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="pulse" size={19} color={colors.brandPrimary} />
            <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>
              Civic Pulse
            </Text>
          </View>
          <View
            style={[
              styles.cityPill,
              {
                backgroundColor: colors.overlayBg,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="location" size={13} color={colors.brandPrimary} />
            <Text style={[styles.cityText, { color: colors.textBody }]}>
              Malang, ID
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={filter.query}
            onChangeText={(text) => setFilter({ query: text })}
            placeholder="Cari jalan atau laporan..."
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
          contentContainerStyle={styles.chipsRow}
        >
          <CategoryChip
            label="Semua"
            showGridIcon
            selected={filter.category === 'semua'}
            onPress={() => setFilter({ category: 'semua' })}
          />
          {CATEGORY_OPTIONS.map((cat) => (
            <CategoryChip
              key={cat}
              label={categoryMeta[cat].shortLabel}
              dotColor={categoryMeta[cat].color}
              selected={filter.category === cat}
              onPress={() => setFilter({ category: cat })}
            />
          ))}
        </ScrollView>

        <View style={styles.statusPills}>
          <Pressable
            onPress={handleToggleGps}
            style={[
              styles.gpsPill,
              {
                backgroundColor: colors.overlayBg,
                borderColor: colors.overlayBorder,
              },
            ]}
          >
            <View
              style={[
                styles.gpsDot,
                {
                  backgroundColor: isTracking
                    ? colors.verified
                    : colors.textSecondary,
                },
              ]}
            />
            <Text style={[styles.gpsText, { color: colors.textBody }]}>
              {isTracking
                ? `GPS Aktif • Akurasi ${accuracy ? `±${Math.round(accuracy)}m` : 'baik'}`
                : 'GPS Nonaktif • Ketuk aktifkan'}
            </Text>
          </Pressable>
        </View>

        {gpsError && (
          <View style={styles.bannerWrap}>
            <OfflineBanner
              variant="geofence"
              title="Kendala Lokasi GPS"
              message={gpsError}
            />
          </View>
        )}

        {isOffline && (
          <View style={styles.bannerWrap}>
            <OfflineBanner variant="offline" />
          </View>
        )}

        {primaryAlert && !dismissedGeofence && (
          <View style={styles.bannerWrap}>
            <OfflineBanner
              variant="geofence"
              title={primaryAlert.zone.name}
              message={
                primaryAlert.is_inside
                  ? `Anda berada di dalam ${primaryAlert.zone.name}. Harap berhati-hati.`
                  : `Anda berada ${formatDistance(primaryAlert.distance_meters)} dari ${primaryAlert.zone.name}.`
              }
              onDismiss={() => setDismissedGeofence(true)}
            />
          </View>
        )}
      </SafeAreaView>

      <View style={styles.rightControls}>
        <Pressable
          onPress={handleToggleGps}
          accessibilityLabel={isTracking ? 'Pusatkan GPS' : 'Aktifkan GPS'}
          style={[
            styles.mapControlBtn,
            {
              backgroundColor: isTracking
                ? colors.brandPrimary
                : colors.surfaceCard,
              borderColor: isTracking ? colors.brandPrimary : colors.border,
            },
          ]}
        >
          <Ionicons
            name="locate"
            size={21}
            color={isTracking ? colors.onBrand : colors.brandPrimary}
          />
        </Pressable>

        <Pressable
          onPress={() => setShowZones((prev) => !prev)}
          accessibilityLabel="Lapisan zona rawan"
          style={[
            styles.mapControlBtn,
            {
              backgroundColor: colors.surfaceCard,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons
            name="layers-outline"
            size={21}
            color={showZones ? colors.brandPrimary : colors.textSecondary}
          />
        </Pressable>
      </View>

      <Pressable
        onPress={() => navigation.navigate('CreateReport')}
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: colors.brandPrimary },
          pressed && styles.fabPressed,
        ]}
      >
        <Ionicons name="add" size={22} color={colors.onBrand} />
        <Text style={[styles.fabText, { color: colors.onBrand }]}>Lapor</Text>
      </Pressable>

      <ReportDetailSheet
        report={selectedReport}
        distanceMeters={selectedDistance}
        isConfirmed={
          selectedReport ? confirmedReportIds.includes(selectedReport.id) : false
        }
        onClose={() => selectReport(null)}
        onFocusMap={handleFocusMap}
        onConfirm={handleConfirmReport}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFill,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  brandTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  cityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  clearBtn: {
    padding: 4,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  statusPills: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gpsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  gpsDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  gpsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bannerWrap: {
    marginTop: 2,
  },
  rightControls: {
    position: 'absolute',
    right: spacing.lg,
    bottom: 92,
    gap: 10,
  },
  mapControlBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: 24,
    height: 48,
    paddingHorizontal: 18,
    borderRadius: radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    elevation: 5,
  },
  fabPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
  fabText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
