import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import type { Report, ReportCategory } from '../types/report';
import { normalizeCoordinates } from '../utils/spatial';

export interface ReportMarkerProps {
  report: Report;
  selected?: boolean;
  onPress?: (reportId: string) => void;
}

function getCategoryIonicon(category: ReportCategory): keyof typeof Ionicons.glyphMap {
  switch (category) {
    case 'jalan_rusak':
      return 'warning';
    case 'lampu_jalan':
      return 'bulb';
    case 'banjir':
      return 'water';
    case 'fasilitas_umum':
      return 'business';
  }
}

/**
 * Pin peta laporan ter-memoize (Kontrak Week 9 + 16ms Mandate).
 */
export const ReportMarker = React.memo(function ReportMarker({
  report,
  selected = false,
  onPress,
}: ReportMarkerProps) {
  const { colors, categoryMeta } = useAppTheme();
  const meta = categoryMeta[report.category];
  const coordinate = normalizeCoordinates(report.latitude, report.longitude);
  if (!coordinate) return null;

  return (
    <Marker
      coordinate={coordinate}
      title={report.title}
      description={report.address}
      tracksViewChanges={false}
      onPress={() => onPress?.(report.id)}
    >
      <View style={styles.wrapper}>
        <View
          style={[
            styles.pinHead,
            { backgroundColor: meta.color },
            selected && {
              borderColor: colors.textPrimary,
              borderWidth: 2.5,
              transform: [{ scale: 1.12 }],
            },
          ]}
        >
          <Ionicons
            name={getCategoryIonicon(report.category)}
            size={15}
            color="#FFFFFF"
          />
        </View>
        <View style={[styles.pinTip, { backgroundColor: meta.color }]} />
      </View>
    </Marker>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 44,
  },
  pinHead: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
    elevation: 4,
  },
  pinTip: {
    width: 8,
    height: 8,
    marginTop: -4,
    transform: [{ rotate: '45deg' }],
    borderRadius: 1,
  },
});
